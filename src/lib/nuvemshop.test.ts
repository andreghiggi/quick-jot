import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { createNuvemshopClient, nextPageUrl, NuvemshopError } from '../../supabase/functions/_shared/nuvemshop-client';
import {
  authorizeUrl, exchangeCode, missingScopes, newState, NUVEMSHOP_WEBHOOK_EVENTS, registerWebhooks, storeDisplayName,
} from '../../supabase/functions/_shared/nuvemshop-auth';
import {
  handleNuvemshopEvent, parseNuvemshopEvent, verifyNuvemshopSignature, type Connection, type WebhookStore,
} from '../../supabase/functions/_shared/nuvemshop-webhook';

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

function client(...responses: Response[]) {
  const fetchFn = vi.fn();
  responses.forEach((r) => fetchFn.mockResolvedValueOnce(r));
  const sleep = vi.fn().mockResolvedValue(undefined);
  return { fetchFn, sleep, api: createNuvemshopClient({ storeId: '123', token: 'tk', fetchFn, sleep }) };
}

describe('cliente da API Nuvemshop', () => {
  it('envia autorização, User-Agent e Content-Type na URL da loja', async () => {
    const { api, fetchFn } = client(json(201, { id: 1 }));
    await api.request('POST', '/products', { name: 'A' });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.nuvemshop.com.br/2025-03/123/products');
    expect(init.headers.Authorization).toBe('Bearer tk');
    expect(init.headers['User-Agent']).toContain('ComandaTech');
    expect(init.headers['Content-Type']).toContain('application/json');
  });

  it('repete após 429, inclusive em POST', async () => {
    const { api, fetchFn, sleep } = client(json(429, {}, { 'x-rate-limit-reset': '1500' }), json(201, { id: 1 }));
    await expect(api.request('POST', '/products', {})).resolves.toMatchObject({ data: { id: 1 } });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(1500);
  });

  it('não repete POST em erro 500, para não duplicar', async () => {
    const { api, fetchFn } = client(json(500, {}));
    await expect(api.request('POST', '/products', {})).rejects.toBeInstanceOf(NuvemshopError);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('repete leitura em erro 502 e desiste no limite', async () => {
    const ok = client(json(502, {}), json(200, []));
    await expect(ok.api.request('GET', '/products')).resolves.toMatchObject({ status: 200 });
    const bad = client(json(503, {}), json(503, {}), json(503, {}), json(503, {}));
    await expect(bad.api.request('GET', '/products')).rejects.toMatchObject({ status: 503 });
    expect(bad.fetchFn).toHaveBeenCalledTimes(4);
  });

  it('junta as páginas pelo cabeçalho Link', async () => {
    const link = '<https://api.nuvemshop.com.br/2025-03/123/products?page=2>; rel="next"';
    const { api, fetchFn } = client(json(200, [1], { link }), json(200, [2]));
    await expect(api.listAll('/products')).resolves.toEqual([1, 2]);
    expect(fetchFn.mock.calls[0][0]).toContain('per_page=200');
  });

  it('trata lista vazia respondida como 404 e preserva outros 404', async () => {
    const empty = client(json(404, { description: 'Last page is 0' }));
    await expect(empty.api.listAll('/webhooks')).resolves.toEqual([]);
    const missing = client(json(404, { description: 'Not Found' }));
    await expect(missing.api.listAll('/webhooks')).rejects.toMatchObject({ status: 404 });
  });

  it('nunca envia o token a outro endereço ou a outra loja', () => {
    expect(nextPageUrl('<https://evil.example/123/products>; rel="next"', '123')).toBeNull();
    expect(nextPageUrl('<http://api.nuvemshop.com.br/2025-03/123/products>; rel="next"', '123')).toBeNull();
    expect(nextPageUrl('<https://api.tiendanube.com/2025-03/999/products>; rel="next"', '123')).toBeNull();
  });
});

describe('autorização Nuvemshop', () => {
  it('monta o link com state imprevisível', () => {
    const state = newState();
    expect(state).toMatch(/^[0-9a-f]{64}$/);
    expect(newState()).not.toBe(state);
    expect(authorizeUrl('55402', state)).toBe(`https://www.nuvemshop.com.br/apps/55402/authorize?state=${state}`);
  });

  it('troca o código pelo token, com os dados no corpo', async () => {
    const fetchFn = vi.fn().mockResolvedValue(json(200, { access_token: 'abc', user_id: 789, scope: 'write_products,write_orders' }));
    const result = await exchangeCode({ appId: '55402', clientSecret: 's', code: 'c' }, fetchFn);
    expect(result).toEqual({ accessToken: 'abc', storeId: '789', scopes: ['write_products', 'write_orders'] });
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toMatchObject({ grant_type: 'authorization_code', code: 'c' });
    expect(missingScopes(result.scopes)).toEqual([]);
  });

  it('recusa resposta sem token, mesmo com status 200', async () => {
    const fetchFn = vi.fn().mockResolvedValue(json(200, { error: 'invalid_grant' }));
    await expect(exchangeCode({ appId: '1', clientSecret: 's', code: 'x' }, fetchFn)).rejects.toThrow('invalid_grant');
  });

  it('registra apenas os avisos que faltam', async () => {
    const url = 'https://exemplo/webhook';
    const request = vi.fn().mockResolvedValue({});
    const listAll = vi.fn().mockResolvedValue([{ id: 1, event: 'order/paid', url }]);
    await expect(registerWebhooks({ request, listAll, count: vi.fn() } as never, url)).resolves.toEqual([]);
    expect(request).toHaveBeenCalledTimes(NUVEMSHOP_WEBHOOK_EVENTS.length - 1);
  });

  it('lê o nome da loja por idioma', () => {
    expect(storeDisplayName({ es: 'Tienda', pt: 'Loja' })).toBe('Loja');
    expect(storeDisplayName('Loja')).toBe('Loja');
    expect(storeDisplayName(null)).toBe('');
  });
});

describe('avisos da Nuvemshop', () => {
  const body = '{"store_id":123,"event":"order/paid","id":9}';

  it('aceita somente a assinatura correta do corpo original', async () => {
    const signature = createHmac('sha256', 'segredo').update(body).digest('hex');
    await expect(verifyNuvemshopSignature(body, signature, 'segredo')).resolves.toBe(true);
    await expect(verifyNuvemshopSignature(body + ' ', signature, 'segredo')).resolves.toBe(false);
    await expect(verifyNuvemshopSignature(body, signature, 'outro')).resolves.toBe(false);
    await expect(verifyNuvemshopSignature(body, null, 'segredo')).resolves.toBe(false);
    await expect(verifyNuvemshopSignature(body, 'zz', 'segredo')).resolves.toBe(false);
  });

  it('identifica os avisos de privacidade sem o campo event', () => {
    expect(parseNuvemshopEvent('{"store_id":1}')?.event).toBe('store/redact');
    expect(parseNuvemshopEvent('{"store_id":1,"customer":{},"orders_to_redact":[1]}')?.event).toBe('customer/redact');
    expect(parseNuvemshopEvent('{"store_id":1,"data_request":{"id":2}}')?.event).toBe('customers/data_request');
    expect(parseNuvemshopEvent('{"store_id":1,"outro":true}')).toBeNull();
    expect(parseNuvemshopEvent('não é json')).toBeNull();
  });

  function store(connection: Connection | null) {
    return {
      findConnection: vi.fn().mockResolvedValue(connection),
      setStatus: vi.fn(), deleteCredentials: vi.fn(), deleteConnection: vi.fn(), saveEvent: vi.fn(),
    } satisfies WebhookStore;
  }
  const connected: Connection = { companyId: 'c1', status: 'connected', connectedAt: '2026-11-30T12:00:00Z' };
  const connectedTs = Date.parse(connected.connectedAt!) / 1000;
  const run = (db: WebhookStore, payload: object) => {
    const raw = JSON.stringify(payload);
    return handleNuvemshopEvent(db, parseNuvemshopEvent(raw)!, raw);
  };

  it('deixa o pedido pendente para processamento', async () => {
    const db = store(connected);
    await run(db, { store_id: 123, event: 'order/paid', id: 9 });
    expect(db.saveEvent).toHaveBeenCalledWith(expect.objectContaining({ status: 'pending', company_id: 'c1', resource_id: '9' }));
    expect(db.setStatus).not.toHaveBeenCalled();
  });

  it('desconecta e apaga o token na desinstalação', async () => {
    const db = store(connected);
    await run(db, { store_id: 123, event: 'app/uninstalled', event_launch_ts: connectedTs + 60 });
    expect(db.deleteCredentials).toHaveBeenCalledWith('c1');
    expect(db.setStatus).toHaveBeenCalledWith('c1', 'disconnected', expect.any(String));
  });

  it('ignora desinstalação antiga reenviada após reconectar', async () => {
    const db = store(connected);
    await run(db, { store_id: 123, event: 'app/uninstalled', event_launch_ts: connectedTs - 60 });
    expect(db.deleteCredentials).not.toHaveBeenCalled();
    expect(db.saveEvent).toHaveBeenCalledWith(expect.objectContaining({ status: 'ignored' }));
  });

  it('suspende e retoma sem reativar loja desconectada', async () => {
    const db = store(connected);
    await run(db, { store_id: 123, event: 'app/suspended' });
    expect(db.setStatus).toHaveBeenCalledWith('c1', 'suspended', expect.any(String));
    const off = store({ ...connected, status: 'disconnected' });
    await run(off, { store_id: 123, event: 'app/resumed' });
    expect(off.setStatus).not.toHaveBeenCalled();
  });

  it('apaga a conexão no pedido de exclusão da loja', async () => {
    const db = store(connected);
    await run(db, { store_id: 123 });
    expect(db.deleteCredentials).toHaveBeenCalledWith('c1');
    expect(db.deleteConnection).toHaveBeenCalledWith('c1');
  });

  it('ignora loja desconhecida', async () => {
    const db = store(null);
    await run(db, { store_id: 555, event: 'order/created', id: 1 });
    expect(db.saveEvent).toHaveBeenCalledWith(expect.objectContaining({ status: 'ignored', company_id: null }));
  });

  it('não registra o evento se a mudança de estado falhar, para haver reenvio', async () => {
    const db = store(connected);
    db.setStatus.mockRejectedValue(new Error('banco'));
    await expect(run(db, { store_id: 123, event: 'app/suspended' })).rejects.toThrow('banco');
    expect(db.saveEvent).not.toHaveBeenCalled();
  });
});
