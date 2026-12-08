// Reordenação dos grupos de adicionais.
// A tela pode mostrar só uma parte dos grupos (uma categoria, uma busca), mas a
// ordem gravada é única por loja. Mover um grupo precisa então trocá-lo com o
// vizinho QUE APARECE na mesma lista, e não com o vizinho da lista geral, que
// pode ser de outra categoria e deixar a tela igual.

export interface OrderableGroup {
  id: string;
  displayOrder: number;
}

/**
 * Devolve a nova ordem completa dos ids (lista geral da loja) após mover `id`
 * uma posição dentro de `visibleIds`. Retorna null quando não há para onde mover.
 * `all` deve vir na ordem em que a tela exibe hoje (empates preservados).
 */
export function moveWithinVisible(
  all: OrderableGroup[],
  visibleIds: string[],
  id: string,
  direction: 'up' | 'down',
): string[] | null {
  const order = all
    .map((g, i) => ({ g, i }))
    .sort((a, b) => a.g.displayOrder - b.g.displayOrder || a.i - b.i)
    .map(x => x.g.id);

  const known = new Set(order);
  const visible = visibleIds.filter(v => known.has(v));
  const pos = visible.indexOf(id);
  if (pos === -1) return null;
  const neighbor = visible[direction === 'up' ? pos - 1 : pos + 1];
  if (!neighbor) return null;

  const without = order.filter(x => x !== id);
  const at = without.indexOf(neighbor);
  without.splice(direction === 'up' ? at : at + 1, 0, id);
  return without;
}

/** Só os grupos cuja posição gravada precisa mudar para refletir `orderedIds`. */
export function orderChanges(
  all: OrderableGroup[],
  orderedIds: string[],
): { id: string; displayOrder: number }[] {
  const current = new Map(all.map(g => [g.id, g.displayOrder]));
  return orderedIds
    .map((id, index) => ({ id, displayOrder: index }))
    .filter(c => current.get(c.id) !== c.displayOrder);
}
