import { describe, expect, it } from 'vitest';
import { resolveOrderDisplayCode } from './orderDisplayCode';

describe('resolveOrderDisplayCode', () => {
  it('usa o mesmo código amigável do card no recibo editado', () => {
    expect(resolveOrderDisplayCode({ shortCode: 'B-205', orderCode: '5C077D', dailyNumber: 12 })).toBe('B-205');
  });

  it('mantém o código hexadecimal como fallback de pedidos antigos', () => {
    expect(resolveOrderDisplayCode({ shortCode: null, orderCode: '5C077D', dailyNumber: 12 })).toBe('5C077D');
  });

  it('mantém o número diário como último fallback', () => {
    expect(resolveOrderDisplayCode({ shortCode: null, orderCode: null, dailyNumber: 12 })).toBe('12');
  });
});
