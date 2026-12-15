import { describe, expect, it } from 'vitest';
import {
  buildPrintRouting,
  groupByStation,
  isMultiPrinterEnabled,
  resolveStationId,
} from './printStationRouting';

const COZINHA = 'st-cozinha';
const SALAO = 'st-salao';
const base = {
  stationIds: [COZINHA, SALAO],
  categoryMappings: [
    { category_id: 'cat-lanches', station_id: COZINHA },
    { category_id: 'cat-bebidas', station_id: SALAO },
  ],
  subcategories: [
    { id: 'sub-sucos', category_id: 'cat-bebidas', print_station_id: COZINHA },
    { id: 'sub-refri', category_id: 'cat-bebidas', print_station_id: null },
  ],
};
const item = (name: string, categoryId?: string | null, subcategoryId?: string | null) => ({ name, categoryId, subcategoryId });
const ref = (i: ReturnType<typeof item>) => ({ categoryId: i.categoryId, subcategoryId: i.subcategoryId });

describe('1 impressora / 2 impressoras', () => {
  it('a loja começa com 1 impressora', () => {
    expect(isMultiPrinterEnabled(undefined)).toBe(false);
    expect(isMultiPrinterEnabled('false')).toBe(false);
    expect(isMultiPrinterEnabled('true')).toBe(true);
  });

  it('com 1 impressora nada é dividido, mesmo com vínculos cadastrados', () => {
    const routing = buildPrintRouting({ ...base, enabled: false });
    const items = [item('X-Burger', 'cat-lanches'), item('Coca', 'cat-bebidas', 'sub-refri')];
    expect(groupByStation(routing, items, ref)).toEqual([{ station_id: null, items }]);
  });

  it('com 2 impressoras lanches vão para a cozinha e bebidas para o salão', () => {
    const routing = buildPrintRouting({ ...base, enabled: true });
    const burger = item('X-Burger', 'cat-lanches');
    const coca = item('Coca', 'cat-bebidas', 'sub-refri');
    const xis = item('Xis', 'cat-lanches');
    expect(groupByStation(routing, [burger, coca, xis], ref)).toEqual([
      { station_id: COZINHA, items: [burger, xis] },
      { station_id: SALAO, items: [coca] },
    ]);
  });

  it('a subcategoria com impressora própria vence a categoria; sem impressora, herda', () => {
    const routing = buildPrintRouting({ ...base, enabled: true });
    expect(resolveStationId(routing, { categoryId: 'cat-bebidas', subcategoryId: 'sub-sucos' })).toBe(COZINHA);
    expect(resolveStationId(routing, { categoryId: 'cat-bebidas', subcategoryId: 'sub-refri' })).toBe(SALAO);
    expect(resolveStationId(routing, { subcategoryId: 'sub-refri' })).toBe(SALAO);
  });

  it('item sem vínculo ou ligado a estação removida sai na impressora principal', () => {
    const routing = buildPrintRouting({ ...base, stationIds: [SALAO], enabled: true });
    expect(resolveStationId(routing, { categoryId: 'cat-sobremesas' })).toBeNull();
    expect(resolveStationId(routing, {})).toBeNull();
    expect(resolveStationId(routing, { categoryId: 'cat-lanches' })).toBeNull();
    expect(resolveStationId(routing, { categoryId: 'cat-bebidas', subcategoryId: 'sub-sucos' })).toBe(SALAO);
  });
});
