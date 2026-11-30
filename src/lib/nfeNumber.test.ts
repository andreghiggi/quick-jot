import { describe, expect, it } from 'vitest';
import { nfeNumberFromKey, resolveNfeNumber } from '../../supabase/functions/_shared/nfe-number';

// Synthetic fixture only: never transmit this key to a fiscal service.
const key = '35261112345678000199550020000000421123456780';

describe('número oficial NF-e modelo 55', () => {
  it('extrai número 42 dos nove dígitos após a série 002', () => {
    expect(key).toHaveLength(44);
    expect(nfeNumberFromKey(key)).toBe('42');
  });
  it('preserva número já informado pelo retorno fiscal', () => {
    expect(resolveNfeNumber({ numero: '73', chave_acesso: key })).toBe('73');
  });
  it('cobre campo ausente, vazio ou zero no retorno da autorização', () => {
    for (const numero of [undefined, null, '', '  ', '0', 0]) {
      expect(resolveNfeNumber({ numero, chave_acesso: key })).toBe('42');
    }
  });
  it('aceita aliases do provedor sem depender do payload de emissão', () => {
    expect(resolveNfeNumber({ chave: key })).toBe('42');
    expect(resolveNfeNumber({ number: 91 })).toBe('91');
  });
  it('não extrai de NFC-e, chave incompleta ou chave não numérica', () => {
    expect(nfeNumberFromKey(key.slice(0, 20) + '65' + key.slice(22))).toBeNull();
    expect(nfeNumberFromKey(key.slice(1))).toBeNull();
    expect(nfeNumberFromKey('x' + key.slice(1))).toBeNull();
  });
  it('não inventa número quando a chave ou o número oficial não existem', () => {
    expect(resolveNfeNumber({})).toBeNull();
    expect(resolveNfeNumber({ numero: 'inválido' })).toBeNull();
    expect(nfeNumberFromKey(key.slice(0, 25) + '000000000' + key.slice(34))).toBeNull();
  });
});