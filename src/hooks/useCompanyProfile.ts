import { useMemo, useCallback } from 'react';
import { useCompanyModules } from '@/hooks/useCompanyModules';
import { getCompanyTerminology, getCompanyProfileText, getProductionText, getProfileHome, getSendToProductionLabel, resolveCompanyProfile } from '@/lib/companyProfile';
import { resolveFloristLook, resolveProfileLook, tabHint } from '@/lib/profileBranding';

export function useCompanyProfile(companyId?: string | null) {
  const { loading, resolved, isModuleEnabled } = useCompanyModules({ companyId: companyId ?? undefined });
  // Regras usam sempre o perfil confirmado pelos módulos da empresa.
  const isFlorist = isModuleEnabled('floricultura');
  const profile = resolveCompanyProfile(isModuleEnabled);
  const isRetail = profile === 'varejo';
  // Só aparência: mantém o visual do perfil enquanto os módulos da mesma empresa carregam.
  const pending = !!companyId && !resolved;
  const hint = tabHint();
  const floristLook = resolveFloristLook(isFlorist, pending, companyId, hint?.profile === 'floricultura' ? hint.companyId : null);
  const look = floristLook ? 'floricultura' : resolveProfileLook(profile, pending, companyId, hint);
  const retailLook = look === 'varejo';
  // Tela inicial do perfil (Varejo → Frente de Caixa), só com o perfil confirmado.
  const profileHome = resolved ? getProfileHome(profile, isModuleEnabled('mercado')) : null;
  const terminology = useMemo(() => getCompanyTerminology(floristLook), [floristLook]);

  const profileText = useCallback((text: string) => getCompanyProfileText(floristLook, text), [floristLook]);
  const productionText = useCallback((text: string) => getProductionText(floristLook, text), [floristLook]);
  const sendToProductionLabel = getSendToProductionLabel(floristLook);
  return {
    isFlorist, floristLook, isRetail, retailLook, profile, look, profileHome, resolved,
    terminology, profileText, productionText, sendToProductionLabel, loading,
  };
}
