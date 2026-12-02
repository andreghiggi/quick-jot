export const FLORIST_PRIMARY_HEX = '#023c1a';
export const DEFAULT_PRIMARY_HEX = '#ef4444';
export const RETAIL_PRIMARY_HEX = '#c2010e';

/** Perfis de empresa; `restaurant` é o padrão de quem não tem perfil próprio. */
export type CompanyProfile = 'restaurant' | 'floricultura' | 'varejo';

/**
 * Perfil confirmado pelos módulos da empresa. Varejo e Floricultura juntos são um
 * cadastro inconsistente (o banco impede): nenhum dos dois é assumido.
 */
export function resolveCompanyProfile(isEnabled: (moduleName: string) => boolean): CompanyProfile {
  const florist = isEnabled('floricultura');
  const retail = isEnabled('varejo');
  if (florist && retail) return 'restaurant';
  return retail ? 'varejo' : florist ? 'floricultura' : 'restaurant';
}

/**
 * Tela inicial própria do perfil, ou null para seguir a regra antiga. O Varejo abre no
 * Frente de Caixa; sem o Frente de Caixa ativo não redireciona, para não entrar em ciclo.
 */
export function getProfileHome(profile: CompanyProfile, frenteCaixaEnabled: boolean): string | null {
  return profile === 'varejo' && frenteCaixaEnabled ? '/frente-caixa' : null;
}

/** Caminho do link de acesso de cada perfil. */
export function getProfileAccessPath(profile: CompanyProfile): string {
  return profile === 'restaurant' ? '/auth' : `/${profile}`;
}

export function getProfileTagline(profile: CompanyProfile): string {
  return profile === 'varejo' ? 'Gestão Inteligente' : getProductTagline(profile === 'floricultura');
}

/** Varejo e Floricultura não usam comandas, mesas nem garçons. */
export function profileUsesTableService(profile: CompanyProfile): boolean {
  return profile === 'restaurant';
}

export interface CompanyTerminology {
  menu: string;
  menuLower: string;
  onlineMenu: string;
  onlineMenuLower: string;
  viewMenu: string;
  importMenu: string;
}

export function getCompanyTerminology(isFlorist: boolean): CompanyTerminology {
  return isFlorist
    ? {
        menu: 'Catálogo',
        menuLower: 'catálogo',
        onlineMenu: 'Catálogo online',
        onlineMenuLower: 'catálogo online',
        viewMenu: 'Ver catálogo',
        importMenu: 'Importar catálogo',
      }
    : {
        menu: 'Cardápio',
        menuLower: 'cardápio',
        onlineMenu: 'Cardápio online',
        onlineMenuLower: 'cardápio online',
        viewMenu: 'Ver cardápio',
        importMenu: 'Importar cardápio',
      };
}

/** Presentation only: never changes routes, origin values or template variables. */
export function getCompanyProfileText(isFlorist: boolean, text: string): string {
  if (!isFlorist) return text;
  return text.replace(/cardápio/gi, (word) =>
    word === word.toUpperCase() ? 'CATÁLOGO' : word[0] === 'C' ? 'Catálogo' : 'catálogo',
  );
}

/** Floricultura não tem cozinha: os textos de tela falam em produção. Só apresentação. */
export function getProductionText(isFlorist: boolean, text: string): string {
  if (!isFlorist) return text;
  return text.replace(/cozinha/gi, (word) =>
    word === word.toUpperCase() ? 'PRODUÇÃO' : word[0] === 'C' ? 'Produção' : 'produção',
  );
}

export function getSendToProductionLabel(isFlorist: boolean): string {
  return isFlorist ? '🌿 Enviar para Produção' : '👨‍🍳 Enviar para Cozinha';
}

export function getCompanyOrderOrigins(isFlorist: boolean) {
  return isFlorist
    ? (['cardapio', 'balcao'] as const)
    : (['cardapio', 'balcao', 'mesa', 'mesa_qr'] as const);
}

export function getPublicMenuColor(isFlorist: boolean, savedColor?: string | null): string {
  const normalized = savedColor?.trim().toLowerCase();
  if (normalized && normalized !== DEFAULT_PRIMARY_HEX) return normalized;
  return isFlorist ? FLORIST_PRIMARY_HEX : DEFAULT_PRIMARY_HEX;
}

export function getProductTagline(isFlorist: boolean): string {
  return isFlorist ? 'Software para Floriculturas' : 'Software para Restaurantes';
}

export function getProductDescription(isFlorist: boolean): string {
  return isFlorist
    ? 'ComandaTech - Software simples e eficiente para gerenciar pedidos da sua floricultura. Controle pedidos, acompanhe o status e aumente suas vendas.'
    : 'ComandaTech - Software simples e eficiente para gerenciar pedidos do seu restaurante. Controle pedidos, acompanhe o status e aumente suas vendas.';
}

/** Floriculturas não usam comandas, mesas nem garçons. */
export function usesTableService(isFlorist: boolean): boolean {
  return !isFlorist;
}

const LOGIN_PROFILE_KEY = 'comandatech_login_profile';

/**
 * Perfil da tela de login: SOMENTE pelo link (?perfil=floricultura).
 * Nada é guardado no aparelho, para não contaminar o login de outras lojas.
 */
export function getLoginIsFlorist(search: string = window.location.search): boolean {
  return new URLSearchParams(search).get('perfil') === 'floricultura';
}

/** Perfil da tela de login: SOMENTE pelo link (?perfil=floricultura | varejo). */
export function getLoginProfile(search: string = window.location.search): CompanyProfile {
  const perfil = new URLSearchParams(search).get('perfil');
  return perfil === 'floricultura' || perfil === 'varejo' ? perfil : 'restaurant';
}

/** Remove memória antiga de perfil gravada por versões anteriores. */
export function clearLegacyLoginProfile() {
  try { localStorage.removeItem(LOGIN_PROFILE_KEY); } catch { /* ignore */ }
}