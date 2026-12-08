import { describe, it, expect } from 'vitest';
import { moveWithinVisible, orderChanges } from './optionalGroupOrder';

const g = (id: string, displayOrder: number) => ({ id, displayOrder });

describe('moveWithinVisible', () => {
  // Açaí: camadas, escolha; no meio há um grupo de outra categoria (pizza).
  const all = [g('camadas', 0), g('pizza', 1), g('escolha', 2), g('cobertura', 3)];
  const acai = ['camadas', 'escolha', 'cobertura'];

  it('desce passando o vizinho visível, mesmo com grupo de outra categoria no meio', () => {
    const next = moveWithinVisible(all, acai, 'camadas', 'down')!;
    const inAcai = next.filter(id => acai.includes(id));
    expect(inAcai).toEqual(['escolha', 'camadas', 'cobertura']);
  });

  it('sobe passando o vizinho visível', () => {
    const next = moveWithinVisible(all, acai, 'escolha', 'up')!;
    expect(next.filter(id => acai.includes(id))).toEqual(['escolha', 'camadas', 'cobertura']);
  });

  it('não move o primeiro para cima nem o último para baixo da lista visível', () => {
    expect(moveWithinVisible(all, acai, 'camadas', 'up')).toBeNull();
    expect(moveWithinVisible(all, acai, 'cobertura', 'down')).toBeNull();
  });

  it('move mesmo quando os grupos têm o mesmo número de ordem', () => {
    const tied = [g('a', 0), g('b', 0), g('c', 0)];
    const next = moveWithinVisible(tied, ['a', 'b', 'c'], 'a', 'down')!;
    expect(next).toEqual(['b', 'a', 'c']);
    expect(orderChanges(tied, next)).toEqual([
      { id: 'a', displayOrder: 1 },
      { id: 'c', displayOrder: 2 },
    ]);
  });
});
