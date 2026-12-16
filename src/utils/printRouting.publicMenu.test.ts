import { beforeEach, describe, expect, it, vi } from 'vitest';

const mock = vi.hoisted(() => ({ rpc: vi.fn(), reads: [] as string[], jobs: [] as any[] }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  rpc: mock.rpc,
  from: (table: string) => {
    mock.reads.push(table);
    const rows: Record<string, any[]> = {
      store_settings: [{ value: 'true' }],
      print_stations: [{ id: 'balcao', name: 'Balcão' }, { id: 'cozinha', name: 'Cozinha' }],
      categories: [{ id: 'lanches', name: 'Lanches' }, { id: 'bebidas', name: 'Bebidas' }],
      category_print_stations: [{ category_id: 'lanches', station_id: 'cozinha' }, { category_id: 'bebidas', station_id: 'balcao' }],
      subcategories: [],
    };
    const chain: any = {
      then: (ok: any) => Promise.resolve({ data: rows[table] ?? [], error: null }).then(ok),
      insert: async (job: any) => { mock.jobs.push(job); return { error: null }; },
    };
    for (const method of ['select', 'eq', 'order', 'limit']) chain[method] = () => chain;
    return chain;
  },
} }));

import { groupItemsByStation, loadPrintRouting } from './printRouting';
import { printOnlyReceipt } from './pdvV2Print';

const BON = '32b71649-461d-4cb6-b26c-12390b090feb';
const snapshot = () => ({
  enabled: true,
  stations: [{ id: 'balcao', name: 'Balcão' }, { id: 'cozinha', name: 'Cozinha' }],
  categories: [{ id: 'lanches', name: 'Lanches' }, { id: 'bebidas', name: 'Bebidas' }],
  mappings: [{ category_id: 'lanches', station_id: 'cozinha' }, { category_id: 'bebidas', station_id: 'balcao' }],
  subcategories: [
    { id: 'refri', category_id: 'bebidas', print_station_id: null },
    { id: 'especial', category_id: 'bebidas', print_station_id: 'cozinha' },
  ],
});
const burger = { name: 'Xis', category: 'Lanches', sub: null };
const drink = { name: 'Refrigerante', category: 'Bebidas', sub: 'refri' };
const group = (items = [burger, drink]) => groupItemsByStation(BON, items, i => i.category, i => i.sub, true);

beforeEach(() => {
  mock.rpc.mockReset().mockResolvedValue({ data: snapshot(), error: null });
  mock.reads.length = 0;
  mock.jobs.length = 0;
});

describe('Cardápio Online e Mesa QR — leitor público por empresa', () => {
  it('divide lanches na cozinha e bebidas no balcão sem SELECT público das tabelas', async () => {
    expect(await group()).toEqual([{ station_id: 'cozinha', items: [burger] }, { station_id: 'balcao', items: [drink] }]);
    expect(mock.rpc).toHaveBeenCalledWith('get_menu_print_routing', { _company_id: BON });
    expect(mock.reads).toEqual([]);
  });

  it('subcategoria própria vence a categoria e sem escolha herda', async () => {
    const special = { ...drink, sub: 'especial' };
    expect(await group([drink, special])).toEqual([{ station_id: 'balcao', items: [drink] }, { station_id: 'cozinha', items: [special] }]);
  });

  it('produto ainda disponível conserva a impressora própria de uma subcategoria inativa', async () => {
    const data = snapshot();
    data.subcategories.push({ id: 'inativa', category_id: 'bebidas', print_station_id: 'cozinha' });
    mock.rpc.mockResolvedValue({ data, error: null });
    const product = { ...drink, sub: 'inativa' };
    expect(await group([product])).toEqual([{ station_id: 'cozinha', items: [product] }]);
  });

  it('recibo preserva a primeira estação cadastrada e o identificador do pedido', async () => {
    await printOnlyReceipt({ companyId: BON, publicMenu: true, sourceOrderId: 'pedido-real',
      orderCode: 'AB7CAE', dailyNumber: 1, shortCode: 'AB7CAE', customerName: 'Cliente',
      items: [{ name: 'Xis', quantity: 1, price: 20 }], total: 20 });
    expect(mock.jobs).toHaveLength(1);
    expect(mock.jobs[0]).toMatchObject({ id: 'pedido-real', company_id: BON, station_id: 'balcao', job_type: 'receipt', printed: false });
    expect(mock.jobs[0].html_content).toContain('Xis');
    expect(mock.reads).toEqual(['print_queue']);
  });

  it('não inventa Balcão como destino se a cozinha for a primeira estação', async () => {
    const data = snapshot(); data.stations.reverse();
    mock.rpc.mockResolvedValue({ data, error: null });
    expect((await loadPrintRouting(BON, true)).receiptStationId).toBe('cozinha');
  });

  it('Impressora única continua com um único papel sem estação', async () => {
    mock.rpc.mockResolvedValue({ data: { ...snapshot(), enabled: false }, error: null });
    expect(await group()).toEqual([{ station_id: null, items: [burger, drink] }]);
    expect((await loadPrintRouting(BON, true)).receiptStationId).toBeNull();
  });

  it('consulta negada não transforma multi-impressoras em impressão geral silenciosa', async () => {
    mock.rpc.mockResolvedValue({ data: null, error: { message: 'permission denied' } });
    await expect(group()).rejects.toThrow('Não foi possível ler as impressoras');
    expect(mock.jobs).toEqual([]);
  });

  it('multi-impressoras sem estações conserva comanda única e recibo na principal', async () => {
    mock.rpc.mockResolvedValue({ data: { ...snapshot(), stations: [] }, error: null });
    expect(await group()).toEqual([{ station_id: null, items: [burger, drink] }]);
    await printOnlyReceipt({ companyId: BON, publicMenu: true, orderCode: 'AB7CAE',
      dailyNumber: 1, customerName: 'Cliente', items: [], total: 20 });
    expect(mock.jobs).toHaveLength(1);
    expect(mock.jobs[0]).toMatchObject({ station_id: null, job_type: 'receipt' });
  });

  it('retorno incompleto não degrada para impressão geral', async () => {
    mock.rpc.mockResolvedValue({ data: { enabled: true }, error: null });
    await expect(group()).rejects.toThrow();
    expect(mock.jobs).toEqual([]);
  });

  it('Garçom/Express da Bon Appetit mantêm as leituras anteriores', async () => {
    expect((await loadPrintRouting(BON)).receiptStationId).toBe('balcao');
    expect(mock.rpc).not.toHaveBeenCalled();
    expect(mock.reads).toContain('print_stations');
  });

  it('qualquer outra loja usa o snapshot público com seu próprio identificador', async () => {
    expect((await loadPrintRouting('outra-loja', true)).receiptStationId).toBe('balcao');
    expect(mock.rpc).toHaveBeenCalledWith('get_menu_print_routing', { _company_id: 'outra-loja' });
    expect(mock.reads).toEqual([]);
  });

  it('leituras consecutivas não reutilizam os destinos de outra empresa', async () => {
    mock.rpc.mockImplementation(async (_name, args) => ({ data: args._company_id === BON
      ? snapshot() : { ...snapshot(), stations: [{ id: 'loja-b', name: 'Loja B' }],
        mappings: [{ category_id: 'lanches', station_id: 'loja-b' }], subcategories: [] }, error: null }));
    expect((await loadPrintRouting(BON, true)).receiptStationId).toBe('balcao');
    expect(await groupItemsByStation('outra-loja', [burger], i => i.category, i => i.sub, true))
      .toEqual([{ station_id: 'loja-b', items: [burger] }]);
    expect((await loadPrintRouting(BON, true)).receiptStationId).toBe('balcao');
  });

  it('categoria sem vínculo usa a principal, sem perder os itens', async () => {
    const unmapped = { ...burger, category: 'Sem vínculo' };
    expect(await group([unmapped, drink])).toEqual([
      { station_id: null, items: [unmapped] }, { station_id: 'balcao', items: [drink] },
    ]);
  });

  it('falha no snapshot não enfileira recibo na impressora principal', async () => {
    mock.rpc.mockResolvedValue({ data: null, error: { message: 'connection failed' } });
    await expect(printOnlyReceipt({ companyId: 'outra-loja', publicMenu: true,
      orderCode: 'AB7CAE', dailyNumber: 1, customerName: 'Cliente', items: [], total: 20 }))
      .rejects.toThrow('Não foi possível ler as impressoras');
    expect(mock.jobs).toEqual([]);
  });
});