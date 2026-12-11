import { applyFiscalPayments, fiscalPaymentObjects } from '../_shared/nfce-payments.ts';
Deno.test('PinPDV PIX não gera grupo card em emissão ou split', () => {
  const tef = { nsu: '123', autorizacao: '456', bandeira: 'PIX', tipo_pagamento: 'pix' as const, valor: 20 };
  const single = fiscalPaymentObjects({ tipo: 'tef', valor: 20, tef });
  const payload: any = {};
  applyFiscalPayments(payload, [{ tipo: 'tef', valor: 20, tef }]);
  if (single.pagamento.card || payload.pag.detPag[0].card || payload.formas_pagamento[0].tipo_integracao) throw new Error('PIX não pode conter card');
});
Deno.test('PinPad mantém XML fiscal de cartão e aprovação', () => {
  const tef = { nsu: '123', autorizacao: '456', adquirente: 'CIELO', bandeira: 'VISA', tipo_pagamento: 'debit' as const, valor: 20 };
  const { pagamento } = fiscalPaymentObjects({ tipo: 'tef', valor: 20, tef });
  if (pagamento.tPag !== '04' || pagamento.card.CNPJ !== '01027058000191' || pagamento.card.cAut !== '456') throw new Error('Dados PinPad divergentes');
});
Deno.test('PinPDV Clover usa Sicredi sem alterar aprovação ou bandeira', () => {
  const tef = { provider: 'pinpdv' as const, nsu: '123', autorizacao: '456', adquirente: 'Clover', bandeira: 'VISA DEBI', tipo_pagamento: 'debit' as const, valor: 20 };
  const { pagamento } = fiscalPaymentObjects({ tipo: 'tef', valor: 20, tef });
  if (pagamento.card.CNPJ !== '01181521000155' || pagamento.card.tBand !== '01' || pagamento.card.cAut !== '456') throw new Error('Tradução Clover divergente');
});
Deno.test('credenciadora desconhecida fora do PinPDV não é inventada nem enviada nula', () => {
  let rejected = false;
  try { fiscalPaymentObjects({ tipo: 'tef', valor: 20, tef: { nsu: '123', autorizacao: '456', adquirente: 'Clover', bandeira: 'VISA', tipo_pagamento: 'credit', valor: 20 } }); } catch { rejected = true; }
  if (!rejected) throw new Error('Credenciadora ausente deve exigir conferência');
});
