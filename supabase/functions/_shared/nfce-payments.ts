/** Pure fiscal translation. Never communicates with payment terminals. */
export type FiscalTef = {
  nsu: string; autorizacao: string; bandeira: string; adquirente?: string;
  cnpj_adquirente?: string; provider?: 'pinpdv' | 'pinpad'; tipo_pagamento: 'credit' | 'debit' | 'pix'; valor: number;
};
export type FiscalPayment = {
  tipo: 'cash' | 'tef' | 'pix' | 'crediario' | 'credit' | 'debit'; valor: number; tef?: FiscalTef;
};
const acquirers: Record<string, string> = {
  GETNET: '10440482000154', CIELO: '01027058000191', STONE: '16501555000157',
  REDE: '01425787000104', PAGSEGURO: '08561701000101', PAGBANK: '08561701000101',
  SAFRAPAY: '58160789000128', MERCADOPAGO: '10573521000191', SUMUP: '18188384000123',
  VERO: '01425787000104', BANRISUL: '92702067000196', SICREDI: '01181521000155',
  // Official Fiserv legal identity: https://www.fiserv.com.br/termos-de-uso/
  FISERV: '04962772000165', BIN: '04962772000165',
};
const normalize = (text: unknown) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
export const DEFAULT_PINPDV_ACQUIRER_CNPJ = '01181521000155';
export function fiscalAcquirerCnpj(tef: FiscalTef): string | null {
  const explicit = String(tef.cnpj_adquirente || '').replace(/\D/g, '');
  if (/^\d{14}$/.test(explicit)) return explicit;
  const name = normalize(tef.adquirente);
  // Explicit CNPJ and recognized acquirers always keep priority.
  if (acquirers[name]) return acquirers[name];
  // Clover/First Data and other SmartPOS integrator labels are not fiscal acquirer IDs.
  // The user-confirmed Sicredi fallback applies only to PinPDV, never to PinPad.
  if (tef.provider === 'pinpdv') return DEFAULT_PINPDV_ACQUIRER_CNPJ;
  return null;
}
export function fiscalCardBrand(brand: string): string {
  const text = normalize(brand);
  const exact: Record<string, string> = { VISA: '01', MASTERCARD: '02', AMEX: '03', 'AMERICAN EXPRESS': '03', MAESTRO: '02', SOROCRED: '04', DINERS: '05', ELO: '06', HIPERCARD: '07', AURA: '08', CABAL: '09' };
  if (exact[text]) return exact[text];
  if (text.includes('VISA')) return '01';
  if (text.includes('MASTER') || text.includes('MAESTRO')) return '02';
  if (text.includes('AMEX') || text.includes('AMERICAN')) return '03';
  if (text.includes('ELO')) return '06';
  if (text.includes('HIPER')) return '07';
  return '99';
}
export function fiscalPaymentObjects(line: FiscalPayment) {
  const valor = Number(line.valor);
  if (!Number.isFinite(valor) || valor <= 0) throw new Error('Pagamento fiscal sem valor válido. Confira a venda, sem cobrar novamente.');
  const map: Record<string, string> = { cash: '01', credit: '03', debit: '04', pix: '17', crediario: '05' };
  if (line.tipo === 'tef' && !line.tef) throw new Error('Dados TEF aprovados ausentes. Confira a venda, sem cobrar novamente.');
  const tPag = line.tipo === 'tef' ? map[line.tef!.tipo_pagamento] : map[line.tipo];
  if (!tPag) throw new Error('Forma de pagamento fiscal não identificada.');
  const vPag = valor.toFixed(2);
  const pagamento: Record<string, any> = { tPag, vPag };
  const detPag: Record<string, any> = { indPag: tPag === '05' ? '1' : '0', tPag, vPag };
  const forma: Record<string, any> = { forma_pagamento: tPag, valor_pagamento: valor };
  // PIX never carries card metadata, regardless of its capture terminal.
  if (line.tipo === 'tef' && (tPag === '03' || tPag === '04')) {
    const tef = line.tef!;
    const CNPJ = fiscalAcquirerCnpj(tef);
    if (!CNPJ) throw new Error('CNPJ da credenciadora não informado ou não reconhecido. Confira a credenciadora do pagamento aprovado; não cobre novamente.');
    const tBand = fiscalCardBrand(tef.bandeira);
    const card = { tpIntegra: '1', CNPJ, tBand, cAut: tef.autorizacao, NSU: tef.nsu };
    Object.assign(pagamento, { tpIntegra: 1, card });
    Object.assign(detPag, { tpIntegra: '1', card, CNPJ, tBand, cAut: tef.autorizacao, NSU: tef.nsu });
    Object.assign(forma, { tipo_integracao: 1, cnpj_credenciadora: CNPJ, bandeira_operadora: tBand, numero_autorizacao: tef.autorizacao });
  } else if (tPag === '03' || tPag === '04') {
    // A manual card is not an integrated TEF transaction.
    pagamento.card = { tpIntegra: '2' };
    detPag.card = { tpIntegra: '2' };
    forma.tipo_integracao = 2;
  }
  return { pagamento, detPag, forma };
}
export function applyFiscalPayments(payload: any, lines: FiscalPayment[]) {
  const objects = lines.filter(line => Number(line.valor) > 0).map(line => fiscalPaymentObjects(line));
  if (!objects.length) throw new Error('Venda sem pagamentos fiscais válidos.');
  delete payload.pagamento;
  payload.pagamentos = objects.map(o => o.pagamento);
  payload.formas_pagamento = objects.map(o => o.forma);
  payload.pag = { detPag: objects.map(o => o.detPag) };
  payload.detPag = payload.pag.detPag;
}
const snapshotPattern = /\[NFCE-PAYMENTS\]([\s\S]*?)\[\/NFCE-PAYMENTS\]/;
export function fiscalPaymentSnapshot(lines: FiscalPayment[]): string {
  return `[NFCE-PAYMENTS]${JSON.stringify(lines)}[/NFCE-PAYMENTS]`;
}
function validated(lines: FiscalPayment[], total: number): FiscalPayment[] {
  if (!Array.isArray(lines) || !lines.length) throw new Error('Pagamentos da venda não encontrados.');
  let cents = 0;
  for (const line of lines) {
    if (!Number.isFinite(Number(line.valor)) || Number(line.valor) <= 0 || !['cash', 'tef', 'pix', 'crediario', 'credit', 'debit'].includes(line.tipo)) throw new Error('Pagamento fiscal salvo inválido.');
    if (line.tipo === 'tef' && (!line.tef || !['credit', 'debit', 'pix'].includes(line.tef.tipo_pagamento))) throw new Error('Dados TEF salvos incompletos.');
    cents += Math.round(Number(line.valor) * 100);
  }
  if (cents !== Math.round(Number(total) * 100)) throw new Error('Pagamentos salvos não conferem com o total da venda. Confira sem cobrar novamente.');
  return lines;
}
function manualType(name: string): FiscalPayment['tipo'] {
  const text = normalize(name);
  if (/DINHEIRO|\bCASH\b/.test(text)) return 'cash';
  if (/\bPIX\b/.test(text)) return 'pix';
  if (/CREDIARIO|CREDITO LOJA/.test(text)) return 'crediario';
  if (/DEBITO/.test(text)) return 'debit';
  if (/CREDITO/.test(text)) return 'credit';
  throw new Error('Forma de pagamento salva não identificada para NFC-e. Confira a venda.');
}
function legacyTef(text: string, valor: number): FiscalTef {
  const match = text.match(/TEF (?:PinPad|SmartPOS): NSU ([^|]*) \| Aut ([^|]*) \| ([^|]*) \| ([^|\n\[]*)\|\s*([^|\n\[]+)/);
  if (!match || !match[1].trim() || !match[2].trim()) throw new Error('Dados TEF da venda incompletos. Confira sem cobrar novamente.');
  const operation = normalize(match[5]);
  const tipo_pagamento = operation.includes('PIX') ? 'pix' : operation.includes('DEBITO') ? 'debit' : /CREDITO|CARTAO/.test(operation) ? 'credit' : null;
  if (!tipo_pagamento) throw new Error('Tipo da operação TEF não identificado.');
  return { provider: /TEF SmartPOS:/.test(text) ? 'pinpdv' : 'pinpad', nsu: match[1].trim(), autorizacao: match[2].trim(), bandeira: match[3].trim(), adquirente: match[4].trim(), tipo_pagamento, valor };
}
export type SavedPayment = { amount: number; integration?: string | null; payment_method_name: string };
/** Read-only reconstruction shared by the list and orphan recovery. */
export function recoverFiscalPayments(input: { notes?: string | null; total: number; payments?: SavedPayment[]; methodName?: string; integration?: string | null }): FiscalPayment[] {
  const notes = input.notes || '';
  const snapshot = notes.match(snapshotPattern);
  if (snapshot) {
    let parsed: FiscalPayment[];
    try { parsed = JSON.parse(snapshot[1]); } catch { throw new Error('Pagamentos fiscais salvos inválidos.'); }
    return validated(parsed, input.total);
  }
  // Legacy multi-payment notes contain each amount next to its own TEF.
  const multi = notes.match(/\[MULTI\]([\s\S]*)/);
  if (multi) {
    const lines = multi[1].split(' || ').map(part => {
      const tefLine = part.match(/^\s*(.*?) R\$(\d+\.\d{2}): (TEF [\s\S]*)/);
      if (tefLine) { const valor = Number(tefLine[2]); return { tipo: 'tef' as const, valor, tef: legacyTef(tefLine[3], valor) }; }
      const manual = part.match(/^\s*(.*?): R\$(\d+\.\d{2})/);
      if (!manual) throw new Error('Divisão de pagamento salva incompleta.');
      return { tipo: manualType(manual[1]), valor: Number(manual[2]) };
    });
    return validated(lines, input.total);
  }
  if (input.payments?.length) {
    const tefCount = input.payments.filter(p => /tef_/.test(p.integration || '')).length;
    if (tefCount > 1) throw new Error('Múltiplos pagamentos TEF sem identificação individual. Confira a venda.');
    return validated(input.payments.map(p => /tef_/.test(p.integration || '')
      ? { tipo: 'tef', valor: Number(p.amount), tef: legacyTef(notes, Number(p.amount)) }
      : { tipo: manualType(p.payment_method_name), valor: Number(p.amount) }), input.total);
  }
  if (/TEF (PinPad|SmartPOS):/.test(notes)) return validated([{ tipo: 'tef', valor: input.total, tef: legacyTef(notes, input.total) }], input.total);
  if (/tef_/.test(input.integration || '')) throw new Error('Dados do pagamento TEF não encontrados. Confira sem cobrar novamente.');
  return validated([{ tipo: manualType(input.methodName || ''), valor: input.total }], input.total);
}
