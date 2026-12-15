import { beforeEach, describe, expect, it, vi } from 'vitest';

const tables = vi.hoisted(() => ({ data: {} as Record<string, unknown[]>, read: [] as string[] }));
vi.mock('@/integrations/supabase/client', () => {
  const chain = (table: string) => {
    const result = { data: tables.data[table] ?? [], error: null };
    const c: any = { then: (ok: (r: typeof result) => unknown) => Promise.resolve(result).then(ok) };
    for (const m of ['select', 'eq', 'order', 'limit', 'in']) c[m] = () => c;
    return c;
  };
  return { supabase: { from: (table: string) => { tables.read.push(table); return chain(table); } } };
});

import { groupItemsByStation } from './printRouting';

const cart = [
  { name: 'X-Burger', category: 'Lanches', sub: null },
  { name: 'Coca', category: 'Bebidas', sub: 'sub-refri' },
  { name: 'Suco', category: 'Bebidas', sub: 'sub-sucos' },
];
const group = () => groupItemsByStation('loja', cart, (i) => i.category, (i) => i.sub);

beforeEach(() => {
  tables.read.length = 0;
  tables.data = {
    print_stations: [{ id: 'cozinha', name: 'Cozinha' }, { id: 'salao', name: 'Salão' }],
    category_print_stations: [
      { category_id: 'c-lanches', station_id: 'cozinha' },
      { category_id: 'c-bebidas', station_id: 'salao' },
    ],
    categories: [{ id: 'c-lanches', name: 'Lanches' }, { id: 'c-bebidas', name: 'Bebidas' }],
    subcategories: [
      { id: 'sub-refri', category_id: 'c-bebidas', print_station_id: null },
      { id: 'sub-sucos', category_id: 'c-bebidas', print_station_id: 'cozinha' },
    ],
  };
});

describe('divisão do pedido por impressora', () => {
  it('loja com 1 impressora: um único papel, sem consultar estações', async () => {
    tables.data.store_settings = [];
    expect(await group()).toEqual([{ station_id: null, items: cart }]);
    expect(tables.read).toEqual(['store_settings']);
  });

  it('loja com 2 impressoras: lanches na cozinha, bebidas no salão, subcategoria própria vence', async () => {
    tables.data.store_settings = [{ value: 'true' }];
    expect(await group()).toEqual([
      { station_id: 'cozinha', items: [cart[0], cart[2]] },
      { station_id: 'salao', items: [cart[1]] },
    ]);
  });
});
