type ProductClassification = {
  ncm?: string | null;
  cfop?: string | null;
  cest?: string | null;
};

/** Model 55 only: product classification wins; linked rule fills blank fields. */
export function nfeProductTax(product: ProductClassification, rule?: ProductClassification | null) {
  const value = (input?: string | null) => input?.trim() || '';
  return {
    ncm: value(product.ncm) || value(rule?.ncm),
    cfop: value(product.cfop) || value(rule?.cfop),
    cest: value(product.cest) || value(rule?.cest) || undefined,
  };
}