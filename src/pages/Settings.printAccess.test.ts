import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

// Exercise the actual JSX gate, not a separate copy of the access rule.
const source = readFileSync(new URL('./Settings.tsx', import.meta.url), 'utf8');
const gate = source.match(/Layout Selection — Super Admin Only \*\/}\s*\{([^&]+)&&/);
const canSeeLayout = new Function('isSuperAdmin', `return Boolean(${gate?.[1] ?? 'undefined'});`);

describe('Layout de impressão exclusivo do Admin Master', () => {
  it('não libera o layout para o administrador de loja', () => {
    const isSuperAdmin = vi.fn(() => false);
    expect(canSeeLayout(isSuperAdmin)).toBe(false);
    expect(isSuperAdmin).toHaveBeenCalledOnce();
  });

  it('libera o layout para o Admin Master', () => {
    const isSuperAdmin = vi.fn(() => true);
    expect(canSeeLayout(isSuperAdmin)).toBe(true);
    expect(isSuperAdmin).toHaveBeenCalledOnce();
  });
});