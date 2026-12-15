/**
 * Regra única de "1 impressora / 2 impressoras".
 * Com 1 impressora (padrão) nada é dividido: tudo sai sem estação.
 * Com 2 impressoras: subcategoria → categoria → impressora principal.
 */
export const MULTI_PRINTER_SETTING_KEY = 'multi_printer_enabled';

export function isMultiPrinterEnabled(value: unknown): boolean {
  return value === true || value === 'true';
}

export interface PrintRouting {
  enabled: boolean;
  stationIds: ReadonlySet<string>;
  categoryStation: ReadonlyMap<string, string>;
  subcategoryStation: ReadonlyMap<string, string>;
  subcategoryCategory: ReadonlyMap<string, string>;
}

export const SINGLE_PRINTER_ROUTING: PrintRouting = {
  enabled: false,
  stationIds: new Set(),
  categoryStation: new Map(),
  subcategoryStation: new Map(),
  subcategoryCategory: new Map(),
};

export function buildPrintRouting(input: {
  enabled: boolean;
  stationIds: string[];
  categoryMappings: { category_id: string; station_id: string }[];
  subcategories: { id: string; category_id: string | null; print_station_id?: string | null }[];
}): PrintRouting {
  if (!input.enabled) return SINGLE_PRINTER_ROUTING;
  const categoryStation = new Map<string, string>();
  for (const m of input.categoryMappings) categoryStation.set(m.category_id, m.station_id);
  const subcategoryStation = new Map<string, string>();
  const subcategoryCategory = new Map<string, string>();
  for (const s of input.subcategories) {
    if (s.category_id) subcategoryCategory.set(s.id, s.category_id);
    if (s.print_station_id) subcategoryStation.set(s.id, s.print_station_id);
  }
  return {
    enabled: true,
    stationIds: new Set(input.stationIds),
    categoryStation,
    subcategoryStation,
    subcategoryCategory,
  };
}

export interface PrintItemRef {
  categoryId?: string | null;
  subcategoryId?: string | null;
}

/** null = impressora principal (padrão do Windows). */
export function resolveStationId(routing: PrintRouting, ref: PrintItemRef): string | null {
  if (!routing.enabled) return null;
  const valid = (id: string | undefined) => (id && routing.stationIds.has(id) ? id : null);
  if (ref.subcategoryId) {
    const own = valid(routing.subcategoryStation.get(ref.subcategoryId));
    if (own) return own;
  }
  const categoryId =
    ref.categoryId || (ref.subcategoryId ? routing.subcategoryCategory.get(ref.subcategoryId) : undefined);
  return categoryId ? valid(routing.categoryStation.get(categoryId)) : null;
}

/** Divide os itens por estação, mantendo a ordem do pedido. */
export function groupByStation<T>(
  routing: PrintRouting,
  items: T[],
  getRef: (item: T) => PrintItemRef,
): { station_id: string | null; items: T[] }[] {
  if (items.length === 0) return [];
  if (!routing.enabled) return [{ station_id: null, items }];
  const groups = new Map<string | null, T[]>();
  for (const item of items) {
    const stationId = resolveStationId(routing, getRef(item));
    const list = groups.get(stationId);
    if (list) list.push(item);
    else groups.set(stationId, [item]);
  }
  return Array.from(groups, ([station_id, groupItems]) => ({ station_id, items: groupItems }));
}
