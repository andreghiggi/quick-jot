import { resolveNfeNumber } from '../../supabase/functions/_shared/nfe-number';

export const normalizeNfeSearch = (value: unknown) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function matchesNfeSearch(record: any, search: string) {
  const term = normalizeNfeSearch(search);
  if (!term) return true;
  const dest = record.destinatario || {};
  const fields = [dest.razao_social, dest.nome, resolveNfeNumber(record), record.chave_acesso, record.protocolo, record.external_id];
  const document = search.replace(/\D/g, '');
  return fields.some(v => normalizeNfeSearch(v).includes(term)) ||
    (/^[\d\s./-]+$/.test(search.trim()) && !!document && [dest.cnpj, dest.cpf].some(v => String(v || '').replace(/\D/g, '').includes(document)));
}

/** Scan scoped pages only for a search, avoiding the old 200-row search blind spot. */
export async function loadNfeSearch(client: any, companyId: string, filters: { status: string; from: string; to: string; excluded: string }, search: string) {
  const results: any[] = [];
  const searching = !!search.trim();
  const size = searching ? 500 : 200;
  for (let offset = 0; ; offset += size) {
    let query = client.from('nfe_records').select('*').eq('company_id', companyId)
      .not('status', 'in', filters.excluded).order('created_at', { ascending: false }).order('id', { ascending: false });
    if (filters.status !== 'all') query = query.eq('status', filters.status);
    if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00-03:00`);
    if (filters.to) query = query.lt('created_at', `${filters.to}T23:59:59.999999-03:00`);
    const { data, error } = await query.range(offset, offset + size - 1);
    if (error) throw error;
    const page = data || [];
    results.push(...page.filter((r: any) => matchesNfeSearch(r, search)));
    if (!searching || page.length < size) return results;
  }
}