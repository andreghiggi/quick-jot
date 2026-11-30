import { useEffect, useRef, useState } from 'react';
import { ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthContext } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { saveCompanyLogo, uploadCompanyLogo } from '@/lib/companyLogo';

export function CompanyLogoSettings() {
  const { company, refetchUserData } = useAuthContext();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const activeCompany = useRef(company?.id);
  const locked = useRef(false);
  activeCompany.current = company?.id;
  useEffect(() => { setFailed(false); }, [company?.id, company?.logo_url]);

  async function changeLogo(file?: File) {
    const companyId = company?.id;
    if (!companyId || locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      if (file) await uploadCompanyLogo(supabase, companyId, file);
      else await saveCompanyLogo(supabase, companyId, null);
      if (activeCompany.current !== companyId) return;
      await refetchUserData();
      toast({ title: file ? 'Logotipo salvo' : 'Logotipo removido' });
    } catch (error) {
      if (activeCompany.current === companyId) toast({ title: 'Não foi possível atualizar o logotipo', description: error instanceof Error ? error.message : 'Tente novamente.', variant: 'destructive' });
    } finally {
      locked.current = false;
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return <Card>
    <CardHeader><CardTitle className="flex items-center gap-2"><ImageIcon className="h-5 w-5" />Logotipo da Empresa</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Selecionar logotipo da empresa" className="hidden" onChange={event => { const file = event.target.files?.[0]; if (file) void changeLogo(file); }} />
      {company?.logo_url && <div className="flex min-h-28 items-center justify-center border rounded-md bg-background p-4">
        {failed ? <span className="text-sm text-muted-foreground">Imagem indisponível</span> : <img src={company.logo_url} alt="Logotipo da empresa" className="max-h-24 max-w-full object-contain" onError={() => setFailed(true)} />}
      </div>}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy || !company?.id} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}{company?.logo_url ? 'Substituir logotipo' : 'Selecionar logotipo'}
        </Button>
        {company?.logo_url && <Button variant="outline" disabled={busy} onClick={() => void changeLogo()}><Trash2 className="mr-2 h-4 w-4" />Remover</Button>}
      </div>
      <p className="text-sm text-muted-foreground">PNG, JPG ou WebP · até 5 MB</p>
    </CardContent>
  </Card>;
}