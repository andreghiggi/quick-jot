// Cliente da Admin API da Nuvemshop. Sem dependências do Deno para poder ser testado.
// Docs: https://nuvemshop.dev/api/getting-started

export const NUVEMSHOP_API_BASE = 'https://api.nuvemshop.com.br/2025-03';
export const NUVEMSHOP_DEFAULT_USER_AGENT = 'ComandaTech (https://app.comandatech.com.br)';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type NuvemshopClientOptions = {
  storeId: string;
  token: string;
  userAgent?: string;
  fetchFn?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  maxAttempts?: number;
  timeoutMs?: number;
};

export class NuvemshopError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, body: unknown, method: string, path: string) {
    super(`Nuvemshop ${method} ${path} respondeu ${status}`);
    this.name = 'NuvemshopError';
    this.status = status;
    this.body = body;
  }
}

export type NuvemshopResponse<T = unknown> = { status: number; data: T; headers: Headers };

/** Quanto esperar antes de repetir uma chamada recusada por limite de uso. */
export function rateLimitDelayMs(headers: Headers, attempt: number): number {
  // x-rate-limit-reset é o tempo (ms) para o balde esvaziar; a vazão é de 2 chamadas/s,
  // então não é preciso esperar o balde inteiro.
  const reset = Number(headers.get('x-rate-limit-reset'));
  const backoff = 600 * 2 ** (attempt - 1);
  if (Number.isFinite(reset) && reset > 0) return Math.min(Math.max(reset, backoff), 20_000);
  return Math.min(backoff, 20_000);
}

/** URL da próxima página, aceita somente se continuar na API da mesma loja. */
export function nextPageUrl(link: string | null, storeId: string): string | null {
  if (!link) return null;
  const match = link.split(',').map((part) => part.match(/<([^>]+)>\s*;\s*rel="?next"?/)).find(Boolean);
  if (!match) return null;
  try {
    const url = new URL(match[1]);
    const hostOk = url.protocol === 'https:' && ['api.nuvemshop.com.br', 'api.tiendanube.com'].includes(url.hostname);
    return hostOk && url.pathname.split('/').includes(storeId) ? url.toString() : null;
  } catch {
    return null;
  }
}

export function createNuvemshopClient(options: NuvemshopClientOptions) {
  const {
    storeId,
    token,
    userAgent = NUVEMSHOP_DEFAULT_USER_AGENT,
    fetchFn = fetch,
    sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
    maxAttempts = 4,
    timeoutMs = 20_000,
  } = options;
  if (!/^\d+$/.test(storeId)) throw new Error('ID de loja Nuvemshop inválido');
  if (!token) throw new Error('Token Nuvemshop ausente');

  async function request<T = unknown>(method: Method, path: string, body?: unknown): Promise<NuvemshopResponse<T>> {
    const url = path.startsWith('https://') ? path : `${NUVEMSHOP_API_BASE}/${storeId}${path}`;
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, 'User-Agent': userAgent };
    if (body !== undefined) headers['Content-Type'] = 'application/json; charset=utf-8';
    // POST não é idempotente: só se repete quando a API garante que não processou (429).
    const idempotent = method !== 'POST';

    for (let attempt = 1; ; attempt++) {
      let res: Response;
      try {
        res = await fetchFn(url, {
          method,
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        if (!idempotent || attempt >= maxAttempts) throw error;
        await sleep(600 * 2 ** (attempt - 1));
        continue;
      }

      const retryable = res.status === 429 || (idempotent && res.status >= 500);
      if (retryable && attempt < maxAttempts) {
        await sleep(rateLimitDelayMs(res.headers, attempt));
        continue;
      }

      const text = await res.text();
      let data: unknown = null;
      if (text) {
        try { data = JSON.parse(text); } catch { data = text; }
      }
      if (!res.ok) throw new NuvemshopError(res.status, data, method, path);
      return { status: res.status, data: data as T, headers: res.headers };
    }
  }

  /** Percorre todas as páginas seguindo o cabeçalho Link. */
  async function listAll<T = unknown>(path: string, maxPages = 500): Promise<T[]> {
    const items: T[] = [];
    let next: string | null = `${path}${path.includes('?') ? '&' : '?'}per_page=200`;
    for (let page = 0; next; page++) {
      if (page >= maxPages) throw new Error(`Paginação da Nuvemshop passou de ${maxPages} páginas`);
      let res: NuvemshopResponse<T[]>;
      try {
        res = await request<T[]>('GET', next);
      } catch (error) {
        // Lista vazia é respondida como 404 "Last page is 0".
        if (error instanceof NuvemshopError && error.status === 404 && /last page is 0/i.test(JSON.stringify(error.body))) return items;
        throw error;
      }
      items.push(...res.data);
      next = nextPageUrl(res.headers.get('link'), storeId);
    }
    return items;
  }

  /** Total de registros de uma lista, lendo apenas um item. */
  async function count(path: string): Promise<number> {
    try {
      const res = await request<unknown[]>('GET', `${path}${path.includes('?') ? '&' : '?'}per_page=1`);
      return Number(res.headers.get('x-total-count') ?? res.data.length);
    } catch (error) {
      if (error instanceof NuvemshopError && error.status === 404 && /last page is 0/i.test(JSON.stringify(error.body))) return 0;
      throw error;
    }
  }

  return { request, listAll, count };
}

export type NuvemshopClient = ReturnType<typeof createNuvemshopClient>;
