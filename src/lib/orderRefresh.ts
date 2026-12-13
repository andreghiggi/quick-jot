/** Read-only safety refresh, independent of the realtime channel's status. */
export function startOrderRefresh(fetchOrders: () => Promise<void>, scheduleFetchOrders: () => void) {
  const interval = window.setInterval(() => { void fetchOrders(); }, 15000);
  const onWake = () => {
    if (document.visibilityState === 'visible') scheduleFetchOrders();
  };
  document.addEventListener('visibilitychange', onWake);
  window.addEventListener('online', onWake);
  window.addEventListener('focus', onWake);
  return () => {
    window.clearInterval(interval);
    document.removeEventListener('visibilitychange', onWake);
    window.removeEventListener('online', onWake);
    window.removeEventListener('focus', onWake);
  };
}