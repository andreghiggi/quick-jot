import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';

// Execute the real submission handler with controlled services, no live order.
const source = readFileSync(new URL('./MesaQR.tsx', import.meta.url), 'utf8');
const start = source.indexOf('  async function confirmOrder()');
const end = source.indexOf('  // ================ RENDER', start);
const handler = ts.transpileModule(source.slice(start, end), {
  compilerOptions: { target: ts.ScriptTarget.ES2022 },
}).outputText;

async function submit(routingFailure: boolean, submitFailure = false) {
  const invoke = vi.fn().mockResolvedValue(submitFailure
    ? { error: new Error('submit failed') }
    : { data: { tabNumber: 1, tableNumber: 2 }, error: null });
  const toast = { error: vi.fn() };
  const setSuccessInfo = vi.fn();
  const groupItemsByStation = vi.fn().mockImplementation(async (_id, items, _cat, _sub, publicMenu) => {
    expect(publicMenu).toBe(true);
    if (routingFailure) throw new Error('routing unavailable');
    return [{ station_id: null, items }];
  });
  const scope = {
    companyId: 'outra-loja', selectedMesa: { number: 2 },
    cart: [{ product: { id: 'produto', name: 'Xis', category: 'Lanches' }, quantity: 1, selectedOptionals: [] }],
    settings: { autoPrintProductionTicket: true, printerPaperSize: '80mm', printLayout: 'v2' },
    categories: [], comandaOnly: false, comandaCards: false, comandaNumber: null,
    setSubmitting: vi.fn(), setSuccessInfo, setCart: vi.fn(), setCartOpen: vi.fn(),
    refreshBoot: vi.fn(), effectiveStoreOpen: () => true, fetchStoreAvailability: async () => null,
    cartItemTotal: () => 20, buildItemDisplayName: () => 'Xis',
    generateProductionTicketHTML: () => '<p>Xis</p>', computeReadyOffsetMinutes: () => 30,
    groupItemsByStation, supabase: { functions: { invoke } }, toast,
    console: { error: vi.fn() },
  };
  const run = new Function(...Object.keys(scope), `${handler}; return confirmOrder();`);
  await run(...Object.values(scope));
  return { invoke, toast, setSuccessInfo };
}

describe('QR de mesa — falha de preparação não se confunde com impressão principal', () => {
  it('salva sem comanda e avisa após a confirmação se o roteamento falhar', async () => {
    const result = await submit(true);
    expect(result.invoke).toHaveBeenCalledWith('mesa-public', expect.objectContaining({
      body: expect.objectContaining({ productionTicketHtml: null, ticketLabel: null }),
    }));
    expect(result.setSuccessInfo).toHaveBeenCalledOnce();
    expect(result.toast.error).toHaveBeenCalledWith(expect.stringContaining('Pedido criado, mas a comanda'));
  });
  it('ausência confirmada de estações envia o papel único e não indica falha', async () => {
    const result = await submit(false);
    expect(result.invoke).toHaveBeenCalledWith('mesa-public', expect.objectContaining({
      body: expect.objectContaining({ productionTicketHtml: '<p>Xis</p>' }),
    }));
    expect(result.setSuccessInfo).toHaveBeenCalledOnce();
    expect(result.toast.error).not.toHaveBeenCalled();
  });
  it('não afirma que o pedido foi criado quando a gravação falhar', async () => {
    const result = await submit(true, true);
    expect(result.setSuccessInfo).not.toHaveBeenCalled();
    expect(result.toast.error).toHaveBeenCalledOnce();
    expect(result.toast.error).toHaveBeenCalledWith('Erro ao enviar pedido: submit failed');
  });
});