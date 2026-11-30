import { describe, expect, it } from 'vitest';
import { loadNfeSearch, matchesNfeSearch } from './nfeSearch';

describe('busca de NF-e', () => {
  it('encontra número oficial sem zeros quando o campo está vazio e só existe a chave', () => {
    const r = { numero: null, chave_acesso: '35261112345678000199550020000001421123456780' };
    expect(matchesNfeSearch(r, '142')).toBe(true);
    expect(matchesNfeSearch(r, '999')).toBe(false);
  });
  const record = { destinatario: { razao_social: 'João Comércio Ltda', cnpj: '12.345.678/0001-99' }, numero: '123' };
  it('busca parte do nome sem depender de acento ou caixa', () => {
    expect(matchesNfeSearch(record, 'JOAO comercio')).toBe(true);
    expect(matchesNfeSearch(record, 'Maria')).toBe(false);
  });
  it('busca CNPJ com e sem máscara e por trecho numérico', () => {
    for (const term of ['12345678000199', '12.345.678/0001-99', '000199']) expect(matchesNfeSearch(record, term)).toBe(true);
    expect(matchesNfeSearch(record, '99999999000100')).toBe(false);
  });
  it('busca nome legado e CPF formatado', () => {
    const r = { destinatario: { nome: 'Ana', cpf: '12345678900' } };
    expect(matchesNfeSearch(r, 'ana')).toBe(true);
    expect(matchesNfeSearch(r, '123.456.789-00')).toBe(true);
  });
  it('busca além das 200 notas e isola empresa/status/período em todas as páginas', async () => {
    const calls: any[] = [];
    const db = { from(table: string) {
      const call: any = { table, filters: [] }; calls.push(call);
      const q: any = { select: () => q, order: () => q,
        eq: (k: string, v: any) => { call.filters.push([k, v]); return q; },
        not: (...args: any[]) => { call.excluded = args; return q; },
        gte: (k: string, v: any) => { call.from = [k, v]; return q; },
        lt: (k: string, v: any) => { call.to = [k, v]; return q; },
        range: (start: number, end: number) => { call.range = [start, end]; return Promise.resolve({ data: start === 0 ? Array.from({ length: 500 }, () => ({ destinatario: { razao_social: 'Outro' } })) : [record], error: null }); },
      }; return q;
    } };
    const result = await loadNfeSearch(db, 'loja', { status: 'autorizada', from: '2026-11-01', to: '2026-11-30', excluded: '(excluida)' }, 'joao');
    expect(result).toEqual([record]);
    expect(calls.map(c => c.range)).toEqual([[0, 499], [500, 999]]);
    for (const c of calls) {
      expect(c.filters).toEqual([['company_id', 'loja'], ['status', 'autorizada']]);
      expect(c.from[1]).toBe('2026-11-01T00:00:00-03:00');
      expect(c.to[1]).toBe('2026-11-30T23:59:59.999999-03:00');
    }
  });
});