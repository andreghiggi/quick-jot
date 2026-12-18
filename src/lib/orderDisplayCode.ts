interface OrderDisplayCodeFields {
  shortCode?: string | null;
  orderCode?: string | null;
  dailyNumber?: number | string | null;
}

/** Código amigável exibido ao lojista, com fallbacks para pedidos antigos. */
export function resolveOrderDisplayCode(order: OrderDisplayCodeFields): string {
  return order.shortCode || order.orderCode || String(order.dailyNumber ?? '');
}
