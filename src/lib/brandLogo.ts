import logoIcon from '@/assets/logo-icon.png';
import floristLogo from '@/assets/logo-floricultura.png';
import retailIcon from '@/assets/logo-varejo-icon.png';
import retailLogo from '@/assets/logo-varejo.png';
import type { CompanyProfile } from '@/lib/companyProfile';

export function getBrandLogo(isFlorist: boolean): string {
  return isFlorist ? floristLogo : logoIcon;
}

/** Mantém o favicon tradicional dos restaurantes e usa a marca verde só no perfil floral. */
export function getBrandFavicon(isFlorist: boolean): string {
  return isFlorist ? '/favicon-florist.png' : '/favicon.png';
}

/** Ícone quadrado do perfil (menu lateral, avatar). */
export function getProfileLogo(profile: CompanyProfile): string {
  return profile === 'varejo' ? retailIcon : getBrandLogo(profile === 'floricultura');
}

/** Logo horizontal com assinatura; só o Varejo tem uma. */
export function getProfileWideLogo(profile: CompanyProfile): string | null {
  return profile === 'varejo' ? retailLogo : null;
}

export function getProfileFavicon(profile: CompanyProfile): string {
  return profile === 'varejo' ? '/favicon-varejo.png' : getBrandFavicon(profile === 'floricultura');
}
