import { describe, expect, it } from 'vitest';
import {
  isNfcePending,
  nfceProxyErrorText,
  pendingNfceLookup,
  postSaleWaiting,
} from './nfcePendingWatch';

describe('espera pós-venda da NFC-e', () => {
  it('libera a tela quando a emissão falhou sem registrar nota', () => {
    expect(postSaleWaiting({ emitting: false, hasRecord: false, status: 'processando', waitExpired: false })).toBe(false);
  });

  it('segura a tela durante a emissão e enquanto a nota registrada está pendente', () => {
    expect(postSaleWaiting({ emitting: true, hasRecord: false, status: 'processando', waitExpired: false })).toBe(true);
    expect(postSaleWaiting({ emitting: false, hasRecord: true, status: 'pendente', waitExpired: false })).toBe(true);
  });

  it('libera a tela ao fim do prazo ou quando a nota resolve', () => {
    expect(postSaleWaiting({ emitting: false, hasRecord: true, status: 'processando', waitExpired: true })).toBe(false);
    expect(postSaleWaiting({ emitting: false, hasRecord: true, status: 'autorizada', waitExpired: false })).toBe(false);
    expect(postSaleWaiting({ emitting: false, hasRecord: true, status: 'rejeitada', waitExpired: false })).toBe(false);
  });

  it('nota pendente sem identificador do emissor é buscada pela venda, nunca reemitida', () => {
    expect(pendingNfceLookup({ nfce_id: 'ff-1', external_id: 'FCX-1' })).toBe('consult');
    expect(pendingNfceLookup({ nfce_id: null, external_id: 'FCX-1' })).toBe('reconcile');
    expect(pendingNfceLookup({ nfce_id: null, external_id: ' ' })).toBe('none');
    expect(pendingNfceLookup(null)).toBe('none');
  });

  it('reconhece só processando e pendente como espera', () => {
    expect(isNfcePending('processando')).toBe(true);
    expect(isNfcePending('pendente')).toBe(true);
    expect(isNfcePending('autorizada')).toBe(false);
    expect(isNfcePending(undefined)).toBe(false);
  });
});

describe('motivo real do erro fiscal', () => {
  it('lê o motivo do corpo, inclusive aninhado, em texto ou lista', () => {
    expect(nfceProxyErrorText({ error: 'Sessão inválida' })).toBe('Sessão inválida');
    expect(nfceProxyErrorText('{"data":{"motivo_rejeicao":"[539] Duplicidade"}}')).toBe('[539] Duplicidade');
    expect(nfceProxyErrorText({ erros: [{ mensagem: 'NCM inválido' }, { message: 'CFOP' }] })).toBe('NCM inválido | CFOP');
    expect(nfceProxyErrorText('Bad Gateway')).toBe('Bad Gateway');
  });

  it('não inventa motivo quando o corpo não traz nenhum', () => {
    expect(nfceProxyErrorText(null)).toBeUndefined();
    expect(nfceProxyErrorText({})).toBeUndefined();
    expect(nfceProxyErrorText('  ')).toBeUndefined();
  });
});
