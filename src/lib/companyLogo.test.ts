import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { saveCompanyLogo, validateCompanyLogo } from './companyLogo';

describe('company logo persistence', () => {
  it('updates only the chosen company and the logo field', async () => {
    const single = vi.fn().mockResolvedValue({ error: null });
    const select = vi.fn(() => ({ single }));
    const eq = vi.fn(() => ({ select }));
    const update = vi.fn(() => ({ eq }));
    const from = vi.fn(() => ({ update }));
    await saveCompanyLogo({ from } as unknown as SupabaseClient, 'tenant-a', 'https://example.com/logo.png');
    expect(from).toHaveBeenCalledWith('companies');
    expect(update).toHaveBeenCalledWith({ logo_url: 'https://example.com/logo.png' });
    expect(eq).toHaveBeenCalledWith('id', 'tenant-a');
    expect(single).toHaveBeenCalledOnce();
  });
  it('removes the logo without deleting company fields or old documents', async () => {
    const update = vi.fn(() => ({ eq: () => ({ select: () => ({ single: async () => ({ error: null }) }) }) }));
    await saveCompanyLogo({ from: () => ({ update }) } as unknown as SupabaseClient, 'tenant-b', null);
    expect(update).toHaveBeenCalledWith({ logo_url: null });
  });
  it('does not report a failed save as successful', async () => {
    const client = { from: () => ({ update: () => ({ eq: () => ({ select: () => ({ single: async () => ({ error: { message: 'Acesso negado' } }) }) }) }) }) };
    await expect(saveCompanyLogo(client as unknown as SupabaseClient, 'tenant-a', null)).rejects.toThrow('Acesso negado');
  });
  it('requires a company before any write', async () => {
    const from = vi.fn();
    await expect(saveCompanyLogo({ from } as unknown as SupabaseClient, '', null)).rejects.toThrow();
    expect(from).not.toHaveBeenCalled();
  });
  it('accepts the supported raster files', () => {
    for (const type of ['image/png', 'image/jpeg', 'image/webp']) expect(() => validateCompanyLogo({ type, size: 1024 })).not.toThrow();
  });
  it('rejects unsupported and oversized images', () => {
    expect(() => validateCompanyLogo({ type: 'image/svg+xml', size: 1024 })).toThrow();
    expect(() => validateCompanyLogo({ type: 'image/png', size: 5 * 1024 * 1024 + 1 })).toThrow();
  });
});