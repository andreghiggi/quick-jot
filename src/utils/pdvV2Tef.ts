// Fluxo TEF (PinPad / SmartPOS) compartilhado pelo PDV V2.
// Replica exatamente a lógica do PDV V1 (src/pages/PDV.tsx) para garantir
// que as integrações homologadas continuem funcionando idênticas.

import { toast } from 'sonner';
import {
  sendPinpadPayment,
  pollPinpadStatus,
  confirmPinpadTransaction,
  cancelPinpadTransaction,
  getPinpadConfig,
} from '@/services/pinpadService';
import {
  sendPaymentToMultiplusCard,
  checkMultiplusCardTransactionStatus,
  abortMultiplusCardSale,
} from '@/services/multiplusCardService';
import type { NFCeTefData } from '@/services/nfceService';
import {
  imprimirComprovanteTefAutomatico,
  imprimirComprovanteTefImediato,
} from '@/utils/tefAutoPrint';

export type TefIntegration = 'tef_pinpad' | 'tef_smartpos';

export interface TefOptions {
  /** 'avista' | 'parcelado' | 'debit' | 'pix' */
  modality: 'avista' | 'parcelado' | 'debit' | 'pix';
  /** Apenas quando modality === 'parcelado' */
  installments?: number;
  /** 'adm' (default) ou 'loja' — usado no rótulo da nota */
  installmentType?: 'adm' | 'loja';
}

export interface RunTefArgs {
  companyId: string;
  integration: TefIntegration;
  amount: number;
  options: TefOptions;
  /** Descrição opcional (ex.: nome do cliente) — apenas SmartPOS */
  description?: string;
  onStatus?: (msg: string) => void;
  /** Impressão TEF imediata (iframe) — setado quando fiscal+TEF ativo no checkout. */
  tefFirstFlow?: boolean;
}

export interface RunTefResult {
  success: boolean;
  errorMessage?: string;
  /** Trecho a anexar nas notes da venda (formato V1) */
  notesFragment?: string;
  /** Dados para passar como `tef` ao emitir NFC-e */
  tefData?: NFCeTefData;
  /**
   * true quando a falha foi indisponibilidade do servidor TEF (rede/DNS/timeout)
   * e a transação NÃO chegou a ser aberta/ficou pendente na maquininha.
   * O checkout usa isso para oferecer "Tentar novamente" ou "Cobrar manual".
   */
  tefUnavailable?: boolean;
}

/**
 * Executa o fluxo TEF completo (CRT → polling → CNF) e devolve os dados
 * para serem persistidos na venda + repassados à NFC-e. Aborta sem criar
 * a venda em qualquer falha — exatamente como o PDV V1.
 */
export async function runTefPayment(args: RunTefArgs): Promise<RunTefResult> {
  const { companyId, integration, amount, options, description, onStatus, tefFirstFlow } = args;
  const tefPaymentType: 'credit' | 'debit' | 'pix' =
    options.modality === 'debit'
      ? 'debit'
      : options.modality === 'pix'
        ? 'pix'
        : 'credit';
  const installmentCount =
    options.modality === 'debit' || options.modality === 'pix'
      ? 1
      : options.modality === 'parcelado'
        ? Math.max(2, options.installments || 2)
        : 1;
  const installmentType = options.installmentType || 'adm';

  if (integration === 'tef_pinpad') {
    onStatus?.('Enviando para PinPad...');
    try {
      const pinpadConfig = await getPinpadConfig(companyId);
      const createResult = await sendPinpadPayment(companyId, {
        amount,
        paymentType: tefPaymentType,
        installments: installmentCount,
        installmentType,
      });

      if (!createResult.success || !createResult.hash) {
        // Sempre avisa o operador — telas sem painel de contingência ficavam
        // sem nenhum retorno quando o servidor TEF estava fora.
        if (createResult.tefUnavailable) {
          toast.error('Servidor TEF (Multiplus) indisponível. Verifique se o aplicativo do TEF está aberto no computador ou escolha outra forma de pagamento.');
        } else {
          toast.error(`Erro TEF PinPad: ${createResult.errorMessage || 'falha ao iniciar'}`);
        }
        return {
          success: false,
          errorMessage: createResult.errorMessage,
          tefUnavailable: createResult.tefUnavailable,
        };
      }

      const crtIdentificacao = createResult.identificacao || '';
      onStatus?.('Aguardando pagamento no PinPad...');

      for (let i = 0; i < 120; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        const statusResult = await pollPinpadStatus(companyId, createResult.hash, pinpadConfig);

        if (statusResult.status === 'processing') {
          onStatus?.('Processando pagamento no PinPad...');
          continue;
        }

        if (statusResult.status === 'approved' && statusResult.success) {
          onStatus?.('Pagamento aprovado!');
          toast.success(`TEF PinPad aprovado! NSU: ${statusResult.nsu}`);

          await confirmPinpadTransaction(companyId, {
            identificacao: crtIdentificacao,
            rede: statusResult.acquirer,
            nsu: statusResult.nsu,
            finalizacao: statusResult.finalizacao,
          });

          // Lojas piloto: impressão imediata não bloqueante (iframe).
          // Demais lojas: modal awaited antes do pop-up NFC-e.
          try {
            if (tefFirstFlow) {
              void imprimirComprovanteTefImediato({
                companyId,
                receiptLines: statusResult.receiptLines,
              });
            } else {
              await imprimirComprovanteTefAutomatico({
                companyId,
                receiptLines: statusResult.receiptLines,
              });
            }
          } catch (e) {
            console.error('[pdvV2Tef] auto-print falhou:', e);
          }

          const installTypeLabel = installmentType === 'adm' ? ' ADM' : ' Loja';
          const installLabel =
            tefPaymentType === 'debit'
              ? ' | Débito'
              : tefPaymentType === 'pix'
                ? ' | PIX'
                : installmentCount > 1
                  ? ` | ${installmentCount}x Cartão${installTypeLabel}`
                  : ' | Crédito à Vista';
          const receiptData =
            statusResult.receiptLines && statusResult.receiptLines.length > 0
              ? ` | [COMPROVANTE]${statusResult.receiptLines.join('\\n')}[/COMPROVANTE]`
              : '';
          // 023-000 da venda original — persistido para reuso no CNC (estorno).
          const ctrlTag = statusResult.controlNumber
            ? ` | [TEF023]${statusResult.controlNumber}[/TEF023]`
            : '';

          return {
            success: true,
            notesFragment: `TEF PinPad: NSU ${statusResult.nsu} | Aut ${statusResult.authorizationCode} | ${statusResult.cardBrand} | ${statusResult.acquirer}${installLabel}${receiptData}${ctrlTag}`,
            tefData: {
              nsu: statusResult.nsu || '',
              autorizacao: statusResult.authorizationCode || '',
              bandeira: statusResult.cardBrand || '',
              adquirente: statusResult.acquirer || '',
              tipo_pagamento: tefPaymentType,
              valor: amount,
            },
          };
        }

        if (
          statusResult.status === 'declined' ||
          statusResult.status === 'cancelled' ||
          statusResult.status === 'error'
        ) {
          const msg =
            statusResult.errorMessage || statusResult.operatorMessage || 'Pagamento não aprovado';
          toast.error(`TEF PinPad: ${msg}`);
          return { success: false, errorMessage: msg };
        }
      }

      toast.warning('Timeout aguardando resposta do PinPad.');
      return { success: false, errorMessage: 'Timeout PinPad' };
    } catch (err: any) {
      console.error('[PDVV2] TEF PinPad error:', err);
      toast.error(`Erro TEF PinPad: ${err?.message || 'Erro desconhecido'}`);
      return { success: false, errorMessage: err?.message };
    }
  }

  // ===== SmartPOS (PINPDV) =====
  onStatus?.('Enviando para maquininha...');
  const tefIdentifier = `pdvv2-${Date.now()}`;
  try {
    const createResult = await sendPaymentToMultiplusCard(companyId, {
      amount,
      paymentType: tefPaymentType,
      installments: installmentCount,
      identifier: tefIdentifier,
      description: description || 'Venda PDV',
    });

    if (!createResult.success) {
      toast.error(`Erro TEF: ${createResult.errorMessage || 'falha ao iniciar'}`);
      return { success: false, errorMessage: createResult.errorMessage };
    }

    onStatus?.('Aguardando pagamento na maquininha...');
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const statusResult = await checkMultiplusCardTransactionStatus(companyId, tefIdentifier);

      if (statusResult.status === 'processing') {
        onStatus?.('Processando pagamento...');
        continue;
      }

      if (statusResult.status === 'approved' && statusResult.success) {
        onStatus?.('Pagamento aprovado!');
        toast.success(`TEF aprovado! NSU: ${statusResult.nsu}`);

        try {
          if (tefFirstFlow) {
            void imprimirComprovanteTefImediato({
              companyId,
              receiptLines: (statusResult as any).receiptLines,
            });
          } else {
            await imprimirComprovanteTefAutomatico({
              companyId,
              receiptLines: (statusResult as any).receiptLines,
            });
          }
        } catch (e) {
          console.error('[pdvV2Tef] auto-print SmartPOS falhou:', e);
        }

        const installTypeLabel = installmentType === 'adm' ? ' ADM' : ' Loja';
        const installLabel =
          tefPaymentType === 'debit'
            ? ' | Débito'
            : tefPaymentType === 'pix'
              ? ' | PIX'
              : installmentCount > 1
                ? ` | ${installmentCount}x Cartão${installTypeLabel}`
                : ' | Crédito à Vista';
        const receiptLines: string[] | undefined = (statusResult as any).receiptLines;
        const receiptData =
          receiptLines && receiptLines.length > 0
            ? ` | [COMPROVANTE]${receiptLines.join('\\n')}[/COMPROVANTE]`
            : '';
        const controlNumber: string | undefined = (statusResult as any).controlNumber;
        const ctrlTag = controlNumber ? ` | [TEF023]${controlNumber}[/TEF023]` : '';
        // Identificador da venda na API PinPDV — persistido para permitir
        // estorno posterior via `reverse-sale` (endpoint /pos-venda/cancelamento).
        const vendaIdentificador: string | undefined =
          (statusResult as any).vendaIdentificador || (statusResult as any).identifier;
        const spTag = vendaIdentificador ? ` | [SPVENDA]${vendaIdentificador}[/SPVENDA]` : '';

        return {
          success: true,
          notesFragment: `TEF SmartPOS: NSU ${statusResult.nsu} | Aut ${statusResult.authorizationCode} | ${statusResult.cardBrand} | ${statusResult.acquirer}${installLabel}${receiptData}${ctrlTag}${spTag}`,
          tefData: {
            // Fiscal origin only, after approval; terminal requests remain unchanged.
            provider: 'pinpdv',
            nsu: statusResult.nsu || '',
            autorizacao: statusResult.authorizationCode || '',
            bandeira: statusResult.cardBrand || '',
            adquirente: statusResult.acquirer || '',
            tipo_pagamento: tefPaymentType,
            valor: amount,
          },
        };
      }

      if (statusResult.status === 'cancelled' || statusResult.status === 'error') {
        const msg = statusResult.errorMessage || 'Pagamento não aprovado';
        toast.error(`TEF: ${msg}`);
        return { success: false, errorMessage: msg };
      }
    }

    toast.warning('Timeout aguardando resposta da maquininha.');
    try { await abortMultiplusCardSale(companyId, tefIdentifier, true); } catch { /* ignore */ }
    return { success: false, errorMessage: 'Timeout SmartPOS' };
  } catch (err: any) {
    console.error('[PDVV2] TEF SmartPOS error:', err);
    toast.error(`Erro TEF: ${err?.message || 'Erro desconhecido'}`);
    return { success: false, errorMessage: err?.message };
  }
}