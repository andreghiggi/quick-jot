import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startOrderRefresh } from './orderRefresh';

describe('atualização de segurança dos pedidos', () => {
  let win: EventTarget & { setInterval: typeof setInterval; clearInterval: typeof clearInterval };
  let doc: EventTarget & { visibilityState: string };
  let stop: (() => void) | undefined;
  beforeEach(() => {
    vi.useFakeTimers();
    win = Object.assign(new EventTarget(), { setInterval, clearInterval });
    doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', doc);
  });
  afterEach(() => { stop?.(); stop = undefined; vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('consulta a cada 15s mesmo sem eventos de um canal conectado', async () => {
    const fetch = vi.fn(async () => {});
    stop = startOrderRefresh(fetch, vi.fn());
    await vi.advanceTimersByTimeAsync(14999);
    expect(fetch).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(15000);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it.each(['focus', 'online', 'visibilitychange'])('atualiza ao receber %s com tela visível', (event) => {
    const schedule = vi.fn();
    stop = startOrderRefresh(vi.fn(async () => {}), schedule);
    (event === 'visibilitychange' ? doc : win).dispatchEvent(new Event(event));
    expect(schedule).toHaveBeenCalledTimes(1);
  });
  it('não dispara atualização por foco de uma aba oculta', () => {
    doc.visibilityState = 'hidden';
    const schedule = vi.fn();
    stop = startOrderRefresh(vi.fn(async () => {}), schedule);
    win.dispatchEvent(new Event('focus'));
    expect(schedule).not.toHaveBeenCalled();
  });
  it('remove timer e eventos ao sair ou trocar de empresa', async () => {
    const fetch = vi.fn(async () => {});
    const schedule = vi.fn();
    stop = startOrderRefresh(fetch, schedule);
    stop();
    await vi.advanceTimersByTimeAsync(30000);
    for (const event of ['focus', 'online']) win.dispatchEvent(new Event(event));
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(fetch).not.toHaveBeenCalled();
    expect(schedule).not.toHaveBeenCalled();
  });
});