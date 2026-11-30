import { nfeProductCode } from '../../supabase/functions/_shared/nfe-product-code';

const digits = (value: unknown) => String(value ?? '').replace(/\D/g, '');
const documentVariants = (doc: string) => [doc, doc.length === 14
  ? doc.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')
  : doc.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')];

/** Only registration/tax fields change; negotiated price and quantity never do. */
export function refreshNfeItem(item: any, product: any, rule: any) {
  return {
    ...item, product_id: product.id, code: nfeProductCode(product), codigo: nfeProductCode(product), cProd: nfeProductCode(product), descricao: product.name,
    gtin: product.gtin || undefined, unidade: product.unit || '',
    ncm: rule?.ncm || product.ncm || '', cfop: rule?.cfop || product.cfop || '',
    cest: rule?.cest || product.cest || undefined, icms_origin: product.icms_origin ?? '',
    csosn: rule?.csosn || '', icms_aliquot: Number(rule?.icms_aliquot) || 0,
    cst_pis: rule?.pis_cst || '', cst_cofins: rule?.cofins_cst || '',
    aliquota_pis: Number(rule?.pis_aliquot) || 0, aliquota_cofins: Number(rule?.cofins_aliquot) || 0,
    ipi_cst: rule?.ipi_cst || '', ipi_aliquot: Number(rule?.ipi_aliquot) || 0,
    quantidade: item.quantidade, valor_unitario: item.valor_unitario,
  };
}

export function refreshNfeRecipient(dest: any, customer: any) {
  const doc = digits(customer.cpf);
  const pj = doc.length === 14 || customer.person_type === 'PJ';
  return {
    ...dest, customer_id: customer.id, tipo: pj ? 'pj' : 'pf', cnpj: pj ? doc : '', cpf: pj ? '' : doc,
    razao: customer.name || '', ie: customer.ie || '',
    indIE: customer.ind_ie_dest || (customer.ie && customer.ie !== 'ISENTO' ? '1' : '9'),
    fone: customer.phone || '', logradouro: customer.address || '', numero: customer.number || '',
    bairro: customer.neighborhood || '', cidade: customer.city || '', uf: customer.state || '',
    cep: customer.cep || '', complemento: customer.complement || '', ibge: customer.ibge_code || '',
  };
}

/** Read-only, tenant-scoped lookup. Failed reads abort rather than passing stale fiscal data as current. */
export async function refreshNfeDuplicate(client: any, companyId: string, source: any) {
  if (!companyId) throw new Error('Selecione uma loja para duplicar a NF-e.');
  const warnings: string[] = [];
  const read = async (query: any) => {
    const { data, error } = await query;
    if (error) throw new Error('Não foi possível atualizar os cadastros da NF-e. Tente duplicar novamente.');
    return data;
  };
  let dest = { ...source.dest };
  const doc = digits(dest.cnpj || dest.cpf);
  let candidates: any[] = [];
  if (dest.customer_id) {
    const customer = await read(client.from('customers').select('*').eq('company_id', companyId).eq('id', dest.customer_id).maybeSingle());
    candidates = customer ? [customer] : [];
  } else if (doc) {
    candidates = await read(client.from('customers').select('*').eq('company_id', companyId).in('cpf', documentVariants(doc)).limit(2)) || [];
  }
  if (candidates.length === 1) dest = refreshNfeRecipient(dest, candidates[0]);
  else warnings.push('Cliente não localizado de forma única no cadastro. Dados originais mantidos; confira o destinatário.');

  const rules = new Map<string, any>();
  const products = new Map<string, any>();
  const items = [];
  for (const item of source.items || []) {
    // Never match a deleted registered ID to a different product reusing its code.
    const field = item.product_id ? 'id' : item.code || item.codigo ? 'code' : 'gtin';
    const value = item.product_id || item.code || item.codigo || item.gtin;
    const key = `${field}:${value}`;
    if (!products.has(key)) {
      const matches = value ? await read(client.from('products').select('*').eq('company_id', companyId).eq(field, value).limit(2)) : [];
      products.set(key, matches?.length === 1 ? matches[0] : null);
    }
    const product = products.get(key);
    if (!product) {
      items.push({ ...item });
      warnings.push(`Produto "${item.descricao}" não localizado de forma única. Dados originais mantidos; revise o item.`);
      continue;
    }
    if (product.active === false) warnings.push(`Produto "${product.name}" está inativo. Revise o item antes de emitir.`);
    const ruleId = product.tax_rule_id;
    if (ruleId && !rules.has(ruleId)) rules.set(ruleId, await read(client.from('tax_rules').select('*').eq('company_id', companyId).eq('id', ruleId).maybeSingle()));
    const rule = ruleId ? rules.get(ruleId) : null;
    if (!rule) warnings.push(`Produto "${product.name}" sem regra tributária vigente. Preencha e revise os dados fiscais antes de emitir.`);
    items.push(refreshNfeItem(item, product, rule));
  }
  // Whitelist form fields: never carry number, key, protocol or external_id.
  const { serie, ambiente, naturezaOperacao, finalidade, dhEmi, dhSaiEnt, indPres, indFinal,
    payments, terms, installments, modFrete, valorFrete, transp, veiculo, vol, xPed, infCpl, infAdFisco, autXml, refs } = source;
  return { form: { serie, ambiente, naturezaOperacao, finalidade, dhEmi, dhSaiEnt, indPres, indFinal,
    dest, items, payments, terms, installments, modFrete, valorFrete, transp, veiculo, vol, xPed, infCpl, infAdFisco, autXml, refs }, warnings: [...new Set(warnings)] };
}