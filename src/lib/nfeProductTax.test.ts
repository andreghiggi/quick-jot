import { describe, expect, it } from 'vitest';
import { nfeProductTax } from './nfeProductTax';

describe('prioridade fiscal do produto na NF-e modelo 55', () => {
  const product = { ncm: '06031900', cest: '0100100', cfop: '5102' };
  const rule = { ncm: '06039000', cest: '0200200', cfop: '6102' };

  it('prioriza NCM do produto sobre a regra', () => {
    expect(nfeProductTax(product, rule).ncm).toBe('06031900');
  });
  it('prioriza CEST do produto sobre a regra', () => {
    expect(nfeProductTax(product, rule).cest).toBe('0100100');
  });
  it('prioriza CFOP do produto sobre a regra', () => {
    expect(nfeProductTax(product, rule).cfop).toBe('5102');
  });
  it('usa a regra somente nos campos vazios do produto', () => {
    expect(nfeProductTax({ ncm: '', cest: null, cfop: '  ' }, rule)).toEqual(rule);
    expect(nfeProductTax({ ncm: product.ncm }, rule)).toEqual({ ...rule, ncm: product.ncm });
  });
  it('não inventa classificação quando produto e regra não a possuem', () => {
    expect(nfeProductTax({}, null)).toEqual({ ncm: '', cfop: '', cest: undefined });
  });
});