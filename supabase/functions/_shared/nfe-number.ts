/** Read the official model-55 number; never allocate fiscal numbering. */
export function nfeNumberFromKey(key: unknown): string | null {
  if (typeof key !== 'string' || !/^\d{44}$/.test(key) || key.slice(20, 22) !== '55') return null;
  const number = Number(key.slice(25, 34));
  return number > 0 ? String(number) : null;
}

export function resolveNfeNumber(record: { numero?: unknown; chave_acesso?: unknown; chave?: unknown; number?: unknown }): string | null {
  for (const value of [record.numero, record.number]) {
    if (typeof value === 'string' || typeof value === 'number') {
      const text = String(value).trim();
      if (/^\d{1,9}$/.test(text) && Number(text) > 0) return text;
    }
  }
  return nfeNumberFromKey(record.chave_acesso) ?? nfeNumberFromKey(record.chave);
}