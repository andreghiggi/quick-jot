import type { SupabaseClient } from '@supabase/supabase-js';
import { uploadCompressedImage } from '@/utils/imageUtils';

const logoTypes = ['image/png', 'image/jpeg', 'image/webp'];

export function validateCompanyLogo(file: Pick<File, 'type' | 'size'>): void {
  if (!logoTypes.includes(file.type)) throw new Error('Selecione uma imagem PNG, JPG ou WebP.');
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) throw new Error('A imagem deve ter até 5 MB e não pode estar vazia.');
}

/** Update only the selected tenant's presentation field, never fiscal records. */
export async function saveCompanyLogo(client: SupabaseClient, companyId: string, logoUrl: string | null) {
  if (!companyId) throw new Error('Empresa não identificada.');
  const { error } = await client.from('companies').update({ logo_url: logoUrl }).eq('id', companyId).select('id').single();
  if (error) throw new Error(error.message || 'Não foi possível salvar o logotipo.');
}

export async function uploadCompanyLogo(client: SupabaseClient, companyId: string, file: File): Promise<string> {
  if (!companyId) throw new Error('Empresa não identificada.');
  validateCompanyLogo(file);
  const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
  const result = await uploadCompressedImage(client, 'product-images', `${companyId}/logos/${crypto.randomUUID()}.${extension}`, file, { maxWidth: 1200, quality: 0.92 });
  if (!result) throw new Error('Não foi possível enviar o logotipo.');
  // Decode before saving: invalid files must never replace the existing logo.
  const image = new Image();
  image.src = result.publicUrl;
  await image.decode();
  await saveCompanyLogo(client, companyId, result.publicUrl);
  return result.publicUrl;
}