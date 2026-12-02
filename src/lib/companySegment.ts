import type { CompanyProfile } from '@/lib/companyProfile';
import { getProfileAccessPath, resolveCompanyProfile } from '@/lib/companyProfile';
import { COMANDATECH_ROOT } from '@/utils/domainRouting';

/** Tipo de negócio escolhido no cadastro da empresa; gravado em company_modules pelo banco. */
export type CompanySegment = 'food' | 'floricultura' | 'varejo';

export const COMPANY_SEGMENTS: { value: CompanySegment; label: string; hint: string }[] = [
  { value: 'food', label: 'Food & Gastronomia', hint: 'Restaurantes, lancherias, pizzarias e delivery' },
  { value: 'floricultura', label: 'Floricultura', hint: 'Catálogo, pedidos com entrega e retirada' },
  { value: 'varejo', label: 'Varejo & Comércio', hint: 'Abre direto no Frente de Caixa' },
];

export function segmentFromModules(isEnabled: (moduleName: string) => boolean): CompanySegment {
  const profile = resolveCompanyProfile(isEnabled);
  return profile === 'restaurant' ? 'food' : profile;
}

export function segmentProfile(segment: CompanySegment): CompanyProfile {
  return segment === 'food' ? 'restaurant' : segment;
}

// O perfil é escolhido no seletor de tipo de negócio, nunca como módulo avulso.
const PROFILE_MODULES = ['floricultura', 'varejo'];
const HIDDEN_BY_SEGMENT: Record<CompanySegment, string[]> = {
  food: [],
  floricultura: ['mesas', 'cardapio_mesa'],
  // Frente de Caixa é nativo do Varejo; os demais são de restaurante.
  varejo: ['mercado', 'cardapio', 'pdv', 'pdv_v2', 'mesas', 'cardapio_mesa'],
};

/** Módulos que podem ser ligados/desligados para o tipo de negócio. */
export function isModuleSelectable(segment: CompanySegment, moduleName: string): boolean {
  return !PROFILE_MODULES.includes(moduleName) && !HIDDEN_BY_SEGMENT[segment].includes(moduleName);
}

/** Link que a loja usa para entrar já com a identidade do seu perfil. */
export function segmentAccessUrl(segment: CompanySegment): string {
  return `https://app.${COMANDATECH_ROOT}${getProfileAccessPath(segmentProfile(segment))}`;
}

/** O que muda ao trocar o tipo de negócio, para confirmar antes de gravar. */
export function segmentChangeSummary(segment: CompanySegment): string {
  if (segment === 'varejo') {
    return 'Liga o Frente de Caixa e desliga Cardápio, Mesas, QR de Mesa, PDVs de restaurante e o perfil Floricultura. A loja passa a entrar pelo link do Varejo e abre direto no Frente de Caixa.';
  }
  if (segment === 'floricultura') {
    return 'Liga o perfil Floricultura e desliga Mesas, QR de Mesa e o perfil Varejo. A loja passa a entrar pelo link da Floricultura.';
  }
  return 'Desliga os perfis Floricultura e Varejo. A loja volta a entrar pelo login tradicional.';
}
