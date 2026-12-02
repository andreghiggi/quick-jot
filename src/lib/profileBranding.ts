import type { CompanyProfile } from '@/lib/companyProfile';

type HintProfile = Exclude<CompanyProfile, 'restaurant'>;

interface TabBrand {
  companyId: string;
  path: string;
  profile: HintProfile;
}

declare global {
  interface Window {
    ComandaTechBranding?: {
      apply: (profile: CompanyProfile | boolean) => void;
      remember: (companyId: string, profile?: CompanyProfile | boolean) => void;
      clear: () => void;
      read: () => TabBrand | null;
    };
  }
}

/** Presentation only: company_modules remains the source of the authenticated profile. */
export function applyProfileBranding(profile: CompanyProfile | boolean, companyId?: string) {
  const name: CompanyProfile = profile === true ? 'floricultura' : profile || 'restaurant';
  if (name !== 'restaurant' && companyId) window.ComandaTechBranding?.remember(companyId, name);
  else window.ComandaTechBranding?.clear();
  window.ComandaTechBranding?.apply(name);
}

/** This tab's hint (sessionStorage only), or null. */
export function tabHint(): { companyId: string; profile: HintProfile } | null {
  try {
    const hint = window.ComandaTechBranding?.read();
    return hint ? { companyId: hint.companyId, profile: hint.profile === 'varejo' ? 'varejo' : 'floricultura' } : null;
  } catch { return null; }
}

/** Company this tab remembers under the given profile, or null. */
export function tabHintCompanyId(profile: HintProfile = 'floricultura'): string | null {
  const hint = tabHint();
  return hint && hint.profile === profile ? hint.companyId : null;
}

/**
 * Look to draw while the company's modules are still loading: the florist look is kept
 * only when this tab already confirmed the same company as florist. Presentation only;
 * rules keep using the confirmed `isFlorist`.
 */
export function resolveFloristLook(
  isFlorist: boolean,
  pending: boolean,
  companyId?: string | null,
  hintCompanyId?: string | null,
): boolean {
  if (isFlorist) return true;
  return pending && !!companyId && hintCompanyId === companyId;
}

/**
 * Same rule for every profile: the confirmed profile wins once modules answered; while
 * they load, only this tab's hint for the same company is drawn. Presentation only.
 */
export function resolveProfileLook(
  confirmed: CompanyProfile,
  pending: boolean,
  companyId?: string | null,
  hint?: { companyId: string; profile: HintProfile } | null,
): CompanyProfile {
  if (confirmed !== 'restaurant' || !pending) return confirmed;
  return companyId && hint && hint.companyId === companyId ? hint.profile : 'restaurant';
}
