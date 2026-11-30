import { describe, expect, it } from 'vitest';
import { refreshNfeDuplicate, refreshNfeItem, refreshNfeRecipient } from './nfeDuplicate';
import { withNfeProductCode } from '../../supabase/functions/_shared/nfe-product-code';

function clientFor(tables: Record<string, any[]>, failTable = '') {
  const calls: Array<{ table: string; filters: Array<[string, unknown]> }> = [];
  return { calls, from(table: string) {
    const filters: Array<[string, unknown]> = [];
    calls.push({ table, filters });
    let rows = tables[table] || [];
    const q: any = {
      select: () => q,
      eq(field: string, value: unknown) { filters.push([field, value]); rows = rows.filter(r => r[field] === value); return q; },
      in(field: string, values: unknown[]) { rows = rows.filter(r => values.includes(r[field])); return q; },
      limit(n: number) { rows = rows.slice(0, n); return q; },
      maybeSingle: () => Promise.resolve({ data: rows[0] || null, error: table === failTable ? new Error('offline') : null }),
      then(resolve: any) { return Promise.resolve({ data: rows, error: table === failTable ? new Error('offline') : null }).then(resolve); },
    }; return q;
  } };
}
const item = { product_id: 'p1', descricao: 'Antigo', quantidade: 3, valor_unitario: 19.9, ncm: '11111111', cfop: '5102', icms_aliquot: 18 };
const product = { id: 'p1', company_id: 'loja', name: 'Atual', code: 'NOVO', gtin: '789', unit: 'CX', price: 99, tax_rule_id: 'r1', ncm: '22222222', icms_origin: '1', active: true };
const rule = { id: 'r1', company_id: 'loja', ncm: '33333333', cfop: '6102', csosn: '101', icms_aliquot: 0, pis_cst: '01', pis_aliquot: 1.65, cofins_cst: '01', cofins_aliquot: 7.6, ipi_cst: '50', ipi_aliquot: 5 };
const customer = { id: 'c1', company_id: 'loja', cpf: '12345678000199', name: 'Cliente Atual', address: 'Rua Nova', number: '20', state: 'RS', city: 'Nova', cep: '90000000', ibge_code: '4314902', ie: '123', phone: '51999999999' };
const form = { dest: { cnpj: '12345678000199', razao: 'Cliente Antigo' }, items: [item], payments: [{ tipo: '17', valor: 59.7 }], installments: [{ valor: 59.7 }], valorFrete: 0, naturezaOperacao: 'Venda', infCpl: 'Observação' };

describe('duplicação atualizada da NF-e', () => {
  it('mantém o preço original de 19,90 mesmo com cadastro em 99,00', () => {
    expect(refreshNfeItem(item, product, rule).valor_unitario).toBe(19.9);
  });
  it('mantém quantidade original de 3', () => {
    expect(refreshNfeItem(item, product, rule).quantidade).toBe(3);
  });
  it('atualiza produto e prioriza NCM do cadastro, mantendo alíquotas da regra', () => {
    expect(refreshNfeItem(item, product, rule)).toMatchObject({ descricao: 'Atual', code: 'NOVO', unidade: 'CX', ncm: '22222222', cfop: '6102', icms_aliquot: 0, aliquota_pis: 1.65, aliquota_cofins: 7.6, ipi_aliquot: 5 });
  });
  it('atualiza CEST e CFOP do produto na duplicação, não da regra nem da nota antiga', () => {
    expect(refreshNfeItem(item, { ...product, cest: '0100100', cfop: '5101' }, { ...rule, cest: '0200200' })).toMatchObject({ cest: '0100100', cfop: '5101', quantidade: 3, valor_unitario: 19.9 });
  });
  it('recorre à regra na duplicação quando classificação do produto estiver vazia', () => {
    expect(refreshNfeItem(item, { ...product, ncm: '', cfop: null, cest: ' ' }, { ...rule, cest: '0200200' })).toMatchObject({ ncm: '33333333', cfop: '6102', cest: '0200200' });
  });
  it('substitui também aliases antigos do código para não emitir cProd desatualizado', () => {
    const updated = refreshNfeItem({ ...item, codigo: 'VELHO', cProd: 'VELHO' }, product, rule);
    expect(withNfeProductCode(updated).codigo).toBe('NOVO');
    expect(withNfeProductCode(updated).cProd).toBe('NOVO');
  });
  it('atualiza destinatário e não repõe endereço/IE apagados no cadastro', () => {
    expect(refreshNfeRecipient({ logradouro: 'Antiga', ie: 'Antiga' }, { ...customer, ie: null, address: null })).toMatchObject({ razao: 'Cliente Atual', logradouro: '', ie: '', indIE: '9', ibge: '4314902' });
  });
  it('preserva pagamentos, parcelas, observações e não copia identidade fiscal', async () => {
    const db = clientFor({ customers: [customer], products: [product], tax_rules: [rule] });
    const result = await refreshNfeDuplicate(db, 'loja', { ...form, external_id: 'original', numero: '123', chave_acesso: 'chave', protocolo: 'protocolo' });
    expect(result.form.payments).toEqual([{ tipo: '17', valor: 59.7 }]);
    expect(result.form.installments).toEqual([{ valor: 59.7 }]);
    expect(result.form.infCpl).toBe('Observação');
    for (const field of ['external_id', 'numero', 'chave_acesso', 'protocolo']) expect(result.form).not.toHaveProperty(field);
    expect(result.warnings).toEqual([]);
    expect(form.items[0].descricao).toBe('Antigo');
  });
  it('isola todas as consultas pela empresa e não aceita produtos de outra loja', async () => {
    const db = clientFor({ customers: [customer], products: [{ ...product, company_id: 'outra' }], tax_rules: [rule] });
    const result = await refreshNfeDuplicate(db, 'loja', form);
    expect(result.form.items[0].descricao).toBe('Antigo');
    expect(result.warnings.length).toBe(1);
    expect(db.calls.every(call => call.filters.some(([f, v]) => f === 'company_id' && v === 'loja'))).toBe(true);
  });
  it('usa ID do cliente para atualizar até um CNPJ alterado', async () => {
    const db = clientFor({ customers: [{ ...customer, cpf: '98765432000100' }], products: [product], tax_rules: [rule] });
    const result = await refreshNfeDuplicate(db, 'loja', { ...form, dest: { ...form.dest, customer_id: 'c1' } });
    expect(result.form.dest.cnpj).toBe('98765432000100');
  });
  it('não substitui ID excluído por outro produto que reutilizou código', async () => {
    const db = clientFor({ customers: [customer], products: [{ ...product, id: 'p2' }], tax_rules: [rule] });
    const result = await refreshNfeDuplicate(db, 'loja', { ...form, items: [{ ...item, code: 'NOVO' }] });
    expect(result.form.items[0].product_id).toBe('p1');
    expect(result.warnings.length).toBe(1);
  });
  it('alerta regra removida e não mantém imposto antigo como atualizado', async () => {
    const db = clientFor({ customers: [customer], products: [product], tax_rules: [] });
    const result = await refreshNfeDuplicate(db, 'loja', form);
    expect(result.form.items[0].csosn).toBe('');
    expect(result.form.items[0].icms_aliquot).toBe(0);
    expect(result.warnings.length).toBe(1);
  });
  it('aborta falha de consulta sem fingir atualização', async () => {
    const db = clientFor({ customers: [customer], products: [product] }, 'products');
    await expect(refreshNfeDuplicate(db, 'loja', form)).rejects.toThrow();
  });
});