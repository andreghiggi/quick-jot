import { useEffect, useLayoutEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { useCompanyProfile } from '@/hooks/useCompanyProfile';
import { getCompanyModules } from '@/lib/companyModulesCache';
import { applyProfileBranding, tabHint } from '@/lib/profileBranding';
import { supabase } from '@/integrations/supabase/client';
import {
  clearLegacyLoginProfile,
  getLoginProfile,
  resolveCompanyProfile,
  type CompanyProfile,
} from '@/lib/companyProfile';

const FLORIST_THEME: Record<string, string> = {
  '--primary': '145 94% 12%',
  '--primary-foreground': '0 0% 100%',
  '--ring': '145 94% 12%',
  '--accent': '145 55% 94%',
  '--accent-foreground': '145 94% 12%',
  '--sidebar-primary': '145 94% 12%',
  '--sidebar-primary-foreground': '0 0% 100%',
  '--sidebar-accent': '145 55% 94%',
  '--sidebar-accent-foreground': '145 94% 12%',
  '--sidebar-ring': '145 94% 12%',
  '--gradient-primary': 'linear-gradient(135deg, hsl(145 94% 12%) 0%, hsl(145 72% 28%) 100%)',
  '--gradient-hero': 'linear-gradient(135deg, hsl(145 94% 12% / 0.1) 0%, hsl(0 0% 98%) 100%)',
  '--shadow-primary': '0 4px 14px -3px hsl(145 94% 12% / 0.4)',
};

// Rubi da marca "Gestão Inteligente" (#C2010E), só no perfil Varejo.
const RETAIL_THEME: Record<string, string> = {
  '--primary': '356 99% 38%',
  '--primary-foreground': '0 0% 100%',
  '--ring': '356 99% 38%',
  '--accent': '356 80% 96%',
  '--accent-foreground': '356 99% 32%',
  '--sidebar-primary': '356 99% 38%',
  '--sidebar-primary-foreground': '0 0% 100%',
  '--sidebar-accent': '356 80% 96%',
  '--sidebar-accent-foreground': '356 99% 32%',
  '--sidebar-ring': '356 99% 38%',
  '--gradient-primary': 'linear-gradient(135deg, hsl(356 99% 38%) 0%, hsl(356 85% 50%) 100%)',
  '--gradient-hero': 'linear-gradient(135deg, hsl(356 99% 38% / 0.1) 0%, hsl(0 0% 98%) 100%)',
  '--shadow-primary': '0 4px 14px -3px hsl(356 99% 38% / 0.4)',
};

const PROFILE_THEMES: Partial<Record<CompanyProfile, Record<string, string>>> = {
  floricultura: FLORIST_THEME,
  varejo: RETAIL_THEME,
};

// Limpa a memória antiga que deixava o login verde para todas as lojas.
clearLegacyLoginProfile();

export function CompanyProfileTheme({ children }: { children: ReactNode }) {
  const { company, user, loading: authLoading, userDataReady } = useAuthContext();
  const { pathname, search } = useLocation();
  // Sem empresa logada não consulta nada: o perfil vem só do link.
  const { profile: companyProfile, look } = useCompanyProfile(company?.id ?? null);
  // Recarregamento: enquanto a sessão ainda identifica a empresa, a indicação da aba
  // mantém o verde; fora disso vale o perfil confirmado (ou o link, no login).
  const sessionPending = authLoading || (!!user && !userDataReady);
  const profile: CompanyProfile = company?.id
    ? look
    : pathname === '/auth'
      ? getLoginProfile(search)
      : (sessionPending && tabHint()?.profile) || 'restaurant';

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') applyProfileBranding(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  useLayoutEffect(() => {
    const theme = PROFILE_THEMES[profile];
    if (!theme) return;
    const root = document.documentElement;
    const previous = new Map<string, string>();
    Object.entries(theme).forEach(([property, value]) => {
      previous.set(property, root.style.getPropertyValue(property));
      root.style.setProperty(property, value);
    });
    root.dataset.companyProfile = profile;

    return () => {
      Object.keys(theme).forEach((property) => {
        const oldValue = previous.get(property);
        if (oldValue) root.style.setProperty(property, oldValue);
        else root.style.removeProperty(property);
      });
      delete root.dataset.companyProfile;
    };
  }, [profile]);

  useEffect(() => {
    if (!company?.id) {
      if (pathname === '/auth' || pathname === '/floricultura' || pathname === '/varejo') {
        applyProfileBranding(pathname === '/auth' ? getLoginProfile(search) : (pathname.slice(1) as CompanyProfile));
      } else if (!authLoading && (!user || userDataReady)) {
        applyProfileBranding(false);
      }
      return;
    }

    // Keep the synchronous bootstrap while the company's modules are loading.
    // Ignore late results from a company that is no longer active.
    let cancelled = false;
    const companyId = company.id;
    void getCompanyModules(companyId).then((modules) => {
      if (cancelled) return;
      const confirmed = resolveCompanyProfile((name) => modules.some((module) => module.module_name === name && module.enabled));
      applyProfileBranding(confirmed, companyId);
    }).catch(() => {
      if (!cancelled) applyProfileBranding(false);
    });
    return () => { cancelled = true; };
  }, [company?.id, pathname, search, authLoading, user?.id, userDataReady, companyProfile]);

  return <>{children}</>;
}
