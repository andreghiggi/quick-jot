import { getProfileLogo } from '@/lib/brandLogo';
import type { CompanyProfile } from '@/lib/companyProfile';

/** Marca do topo do menu lateral; só o Varejo ganha a assinatura "Gestão Inteligente". */
export function SidebarBrand({ look, companyName }: { look: CompanyProfile; companyName?: string | null }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center bg-white shadow-sm">
        <img src={getProfileLogo(look)} alt="ComandaTech" className="w-8 h-8 object-contain" />
      </div>
      <div className="flex flex-col">
        <span className="font-bold text-primary">ComandaTech</span>
        {look === 'varejo' && (
          <span className="text-[10px] font-semibold uppercase tracking-wide text-primary leading-tight">
            Gestão Inteligente
          </span>
        )}
        <span className="text-xs text-muted-foreground truncate max-w-[140px]">
          {companyName || 'Sem empresa'}
        </span>
      </div>
    </div>
  );
}
