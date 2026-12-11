import { describe, expect, it, vi } from 'vitest';
import { applyFiscalPayments, fiscalAcquirerCnpj, fiscalCardBrand, fiscalPaymentObjects, fiscalPaymentSnapshot, recoverFiscalPayments, type FiscalTef } from '../../supabase/functions/_shared/nfce-payments';
vi.mock('@/utils/pdvV2Tef', () => ({ runTefPayment: vi.fn() }));
vi.mock('@/services/pinpadService', () => ({}));
import { buildPagamentosSplit } from '@/utils/pdvV2MultiPayment';
const tef: FiscalTef = { nsu: '123456', autorizacao: '654321', bandeira: 'MASTERCARD CREDI', adquirente: 'Fiserv', tipo_pagamento: 'credit', valor: 20 };
const notes = 'TEF SmartPOS: NSU 123456 | Aut 654321 | MASTERCARD CREDI | Fiserv | Crédito à Vista | [SPVENDA]sale-1[/SPVENDA]';
describe('tradução fiscal sem chamadas de cobrança', () => {
  it('usa o CNPJ oficial Fiserv/Bin, nunca o CNPJ incorreto do plano', () => {
    expect(fiscalAcquirerCnpj(tef)).toBe('04962772000165');
    expect(fiscalAcquirerCnpj({ ...tef, adquirente: ' bin ' })).toBe('04962772000165');
  });
  it('prioriza CNPJ explícito retornado e preserva credenciadora do PinPad', () => {
    expect(fiscalAcquirerCnpj({ ...tef, cnpj_adquirente: '01.027.058/0001-91' })).toBe('01027058000191');
    expect(fiscalAcquirerCnpj({ ...tef, adquirente: 'CIELO' })).toBe('01027058000191');
  });
  it('não inventa credenciadora para retorno vazio ou integrador Multiplus', () => {
    for (const adquirente of ['', 'Multiplus Card', 'desconhecida']) {
      expect(() => fiscalPaymentObjects({ tipo: 'tef', valor: 20, tef: { ...tef, adquirente } })).toThrow('credenciadora');
    }
  });
  it.each(['Clover', 'CLOVER', 'Clover Flex', 'CLOVER MINI', 'First Data', 'FIRSTDATA'])('PinPDV %s usa o fallback fiscal Sicredi', adquirente => {
    expect(fiscalAcquirerCnpj({ ...tef, provider: 'pinpdv', adquirente })).toBe('01181521000155');
  });
  it('fallback Sicredi é padrão só para PinPDV sem identificação fiscal específica, não um piloto de loja', () => {
    for (const adquirente of ['', 'Multiplus Card', 'undefined', 'integrador futuro']) {
      expect(fiscalAcquirerCnpj({ ...tef, provider: 'pinpdv', adquirente })).toBe('01181521000155');
    }
    expect(fiscalAcquirerCnpj({ ...tef, provider: 'pinpad', adquirente: '' })).toBeNull();
    expect(fiscalAcquirerCnpj({ ...tef, provider: 'pinpad', adquirente: 'Clover' })).toBeNull();
    expect(fiscalAcquirerCnpj({ ...tef, provider: 'pinpdv', adquirente: 'CIELO' })).toBe('01027058000191');
    expect(fiscalAcquirerCnpj({ ...tef, provider: 'pinpdv', cnpj_adquirente: '01027058000191' })).toBe('01027058000191');
  });
  it('tradução das linhas conserva origem fiscal sem mutar aprovação', () => {
    const line = { payment_method_id: 'p', payment_name: 'Smart', amount: 20, integration: 'tef_smartpos' as const, tef: { ...tef, adquirente: '' } };
    const result = buildPagamentosSplit([line]);
    expect(result[0].tef?.provider).toBe('pinpdv');
    expect(fiscalPaymentObjects(result[0]).pagamento.card.CNPJ).toBe('01181521000155');
    expect(line.tef).not.toHaveProperty('provider');
  });
  it.each([['MASTERCARD CREDI', '02'], ['VISA DEBI', '01'], ['ELO CREDITO', '06'], ['AMERICAN EXPRESS CREDI', '03'], ['HIPERCARD CREDI', '07'], ['MAESTRO', '02'], ['DINERS', '05'], ['OUTRA', '99']])('normaliza bandeira %s para %s', (brand, code) => expect(fiscalCardBrand(brand)).toBe(code));
  it('preserva os campos fiscais do cartão PinPad e autorização', () => {
    const result = fiscalPaymentObjects({ tipo: 'tef', valor: 20, tef: { ...tef, adquirente: 'CIELO', bandeira: 'VISA' } });
    expect(result.pagamento).toEqual({ tPag: '03', vPag: '20.00', tpIntegra: 1, card: { tpIntegra: '1', CNPJ: '01027058000191', tBand: '01', cAut: '654321', NSU: '123456' } });
    expect(result.detPag.cAut).toBe('654321');
  });
  it('PIX via PinPDV não inclui card ou aliases de cartão, mesmo sem credenciadora', () => {
    const result = fiscalPaymentObjects({ tipo: 'tef', valor: 20, tef: { ...tef, tipo_pagamento: 'pix', adquirente: '' } });
    expect(result).toEqual({ pagamento: { tPag: '17', vPag: '20.00' }, detPag: { indPag: '0', tPag: '17', vPag: '20.00' }, forma: { forma_pagamento: '17', valor_pagamento: 20 } });
  });
  it('usa a mesma tradução no split e no singular e não modifica entrada', () => {
    const payload: any = { pagamento: { tPag: '01' } };
    const line = { tipo: 'tef' as const, valor: 20, tef };
    const original = JSON.stringify(line);
    applyFiscalPayments(payload, [{ tipo: 'cash', valor: 10 }, line]);
    expect(payload.pagamento).toBeUndefined();
    expect(payload.pagamentos[1]).toEqual(fiscalPaymentObjects(line).pagamento);
    expect(payload.pag.detPag[1]).toEqual(fiscalPaymentObjects(line).detPag);
    expect(JSON.stringify(line)).toBe(original);
  });
  it('dados TEF ausentes nunca se transformam em dinheiro', () => {
    expect(() => applyFiscalPayments({}, [{ tipo: 'tef', valor: 20 }])).toThrow('Dados TEF');
  });
  it('PIX e cartões manuais conservam tipo sem se tornar TEF', () => {
    const lines = buildPagamentosSplit(['Dinheiro', 'PIX', 'Cartão Crédito', 'Cartão Débito'].map(payment_name => ({ payment_name, payment_method_id: 'p', amount: 10 })));
    expect(lines.map(l => l.tipo)).toEqual(['cash', 'pix', 'credit', 'debit']);
    expect(fiscalPaymentObjects(lines[2]).pagamento.card).toEqual({ tpIntegra: '2' });
  });
});
describe('recuperação fiscal somente leitura da venda', () => {
  it('restaura snapshot com duas aprovações distintas e parcelas exatas', () => {
    const lines = [{ tipo: 'tef' as const, valor: 20, tef }, { tipo: 'tef' as const, valor: 10, tef: { ...tef, valor: 10, nsu: 'segundo' } }];
    expect(recoverFiscalPayments({ notes: fiscalPaymentSnapshot(lines), total: 30 })).toEqual(lines);
  });
  it('não aceita snapshot corrompido nem soma divergente', () => {
    expect(() => recoverFiscalPayments({ notes: '[NFCE-PAYMENTS]bad[/NFCE-PAYMENTS]', total: 20 })).toThrow('inválidos');
    expect(() => recoverFiscalPayments({ notes: fiscalPaymentSnapshot([{ tipo: 'cash', valor: 10 }]), total: 20 })).toThrow('não conferem');
  });
  it('recupera cada TEF legacy do seu próprio segmento, não duplica o primeiro NSU', () => {
    const multi = `[MULTI] Smart R$20.00: ${notes} || Smart R$10.00: ${notes.replace('123456', '234567')}`;
    const lines = recoverFiscalPayments({ notes: multi, total: 30 });
    expect(lines.map(l => [l.valor, l.tef?.nsu])).toEqual([[20, '123456'], [10, '234567']]);
  });
  it('recupera divisão dinheiro e TEF pelas observações antigas', () => {
    const result = recoverFiscalPayments({ notes: `[MULTI] Dinheiro: R$10.00 || Smart R$20.00: ${notes}`, total: 30 });
    expect(result.map(l => [l.tipo, l.valor])).toEqual([['cash', 10], ['tef', 20]]);
  });
  it('usa a forma single salva e identifica cartão e PIX sem presumir dinheiro', () => {
    expect(recoverFiscalPayments({ total: 20, methodName: 'PIX' })).toEqual([{ tipo: 'pix', valor: 20 }]);
    expect(recoverFiscalPayments({ total: 20, methodName: 'Cartão Débito' })).toEqual([{ tipo: 'debit', valor: 20 }]);
    expect(recoverFiscalPayments({ total: 20, notes })[0].tef?.nsu).toBe('123456');
  });
  it('usa valores persistidos sem atribuir todo total ao único TEF de um split', () => {
    const lines = recoverFiscalPayments({ total: 30, notes, payments: [{ amount: 10, payment_method_name: 'Dinheiro' }, { amount: 20, payment_method_name: 'Smart', integration: 'tef_smartpos' }] });
    expect(lines.map(l => l.valor)).toEqual([10, 20]);
  });
  it('recusa dados insuficientes e múltiplos TEFs sem evidência individual', () => {
    expect(() => recoverFiscalPayments({ total: 20, integration: 'tef_smartpos' })).toThrow('TEF');
    expect(() => recoverFiscalPayments({ total: 20 })).toThrow('não identificada');
    expect(() => recoverFiscalPayments({ total: 20, notes, payments: [1, 2].map(() => ({ amount: 10, integration: 'tef_smartpos', payment_method_name: 'Smart' })) })).toThrow('individual');
  });
});
