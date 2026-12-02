import { useCompanyModules } from '@/hooks/useCompanyModules';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  Monitor,
  Loader2,
  Copy,
  Store
} from 'lucide-react';
import { toast } from 'sonner';
import { CompanySegmentPicker } from '@/components/admin/CompanySegmentPicker';
import {
  COMPANY_SEGMENTS, isModuleSelectable, segmentAccessUrl, segmentChangeSummary, segmentFromModules,
  type CompanySegment,
} from '@/lib/companySegment';

interface CompanyModulesControlProps {
  companyId: string;
}

const AVAILABLE_MODULES = [
  {
    name: 'pdv',
    label: 'PDV V1 — Sistema atual',
    description: 'Sistema de vendas atual com abertura/fechamento de caixa e formas de pagamento'
  },
  {
    name: 'pdv_v2',
    label: 'PDV V2 — Nova Central Operacional',
    description: 'Nova interface unificada com pedidos online + balcão, mesas e cobrança integrada (em testes)'
  },
  {
    name: 'mesas',
    label: 'Controle de Mesas',
    description: 'Gestão de mesas e comandas para garçons, integrado ao PDV'
  },
  {
    name: 'whatsapp',
    label: 'WhatsApp - Notificações',
    description: 'Envio automático de mensagens de status dos pedidos via WhatsApp (Evolution API)'
  },
  {
    name: 'fiscal',
    label: 'Fiscal - NFC-e',
    description: 'Configuração de regras tributárias (Simples Nacional) para emissão de NFC-e'
  },
  {
    name: 'nfe',
    label: 'Fiscal - NF-e (modelo 55)',
    description: 'Habilita emissão de NF-e modelo 55 (avulsa e a partir de vendas). Módulo independente do NFC-e — usa o mesmo token Fiscal Flow, mas com série/numeração/monitor próprios.'
  },
  {
    name: 'nfse',
    label: 'Fiscal - NFS-e (Nacional)',
    description: 'Habilita emissão de NFS-e Nacional (padrão SEFIN/ADN) via Fiscal Flow. Módulo independente do NF-e/NFC-e — usa o mesmo token, com ambiente/série/município/regime tributário configurados em Fiscal.'
  },
  {
    name: 'sales_campaigns',
    label: 'Campanhas de Vendas',
    description: 'Envio em massa de mensagens promocionais para a base de clientes via WhatsApp'
  },
  {
    name: 'cardapio_mesa',
    label: 'Cardápio de Mesa (QR)',
    description: 'Cardápio público para QR Code nas mesas. Cliente informa o número da mesa e faz o pedido (apenas itens marcados como item de mesa). Requer o módulo Controle de Mesas ativo.'
  },
  {
    name: 'mercado',
    label: 'Loja / Frente de Caixa',
    description: 'Habilita recursos para lojas/mini mercados: busca por código de barras (GTIN) e SKU no PDV, leitura de etiquetas EAN-13 pesáveis e (em breve) Frente de Caixa dedicado. Não altera nada do fluxo atual — só adiciona.'
  },
  {
    name: 'cardapio',
    label: 'Cardápio Digital / Pedidos',
    description: 'Liga o módulo de cardápio e pedidos online (Dashboard de Pedidos, Cardápio público, Cupons, Combos, WhatsApp Ordering, Mesas). DESLIGAR apenas em lojas que serão SÓ Loja (sem cardápio digital) — a sidebar fica enxuta e a home cai direto na Frente de Caixa. Lojas existentes mantêm este módulo ATIVO por padrão.'
  },
  {
    name: 'floricultura',
    label: 'Perfil Floricultura',
    description: 'Aplica identidade verde e linguagem de catálogo somente nesta empresa. Não altera PDV, pedidos, fiscal, financeiro, impressão, TEF ou outros módulos.'
  },
  {
    name: 'financeiro',
    label: 'Financeiro (Crediário / Contas a Receber)',
    description: 'Habilita o módulo Financeiro: Contas a Receber alimentado automaticamente pelo Crediário na Frente de Caixa. Requer o módulo Loja / Frente de Caixa. Não altera Caixa, TEF, NFC-e, PDV V2, Pedido Express ou impressão. Contas a Pagar e Fluxo de Caixa consolidado ficam para fases futuras.'
  },
  {
    name: 'pinpdv_v1',
    label: 'PinPDV v1 — SmartPOS (piloto)',
    description: 'Integração com maquininha SmartPOS PinPDV (Multiplus) como recurso NOVO — não altera nada do TEF/PinPad atual, que continua funcionando exatamente como hoje. v1 cobre 1 terminal por loja (ideal para lojas com 1 caixa). v1.1 (múltiplos caixas + trava) e v2 (pool de terminais + dashboard online) ficam scaffoldados e desligados por padrão.'
  }
];

export function CompanyModulesControl({ companyId }: CompanyModulesControlProps) {
  const { modules, loading, toggleModule, setSegment, isModuleEnabled } = useCompanyModules({ companyId });
  const [pendingSegment, setPendingSegment] = useState<CompanySegment | null>(null);
  const [savingSegment, setSavingSegment] = useState(false);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  // Regra de exclusividade: ao ativar pdv_v2, desativa pdv. Ao ativar pdv, desativa pdv_v2.
  async function handleToggle(moduleName: string, checked: boolean) {
    if (checked && moduleName === 'pdv' && isModuleEnabled('pdv_v2')) {
      await toggleModule('pdv_v2', false);
    }
    if (checked && moduleName === 'pdv_v2' && isModuleEnabled('pdv')) {
      await toggleModule('pdv', false);
    }
    await toggleModule(moduleName, checked);
  }

  const segment = segmentFromModules(isModuleEnabled);
  const accessUrl = segmentAccessUrl(segment);

  async function confirmSegment() {
    if (!pendingSegment) return;
    setSavingSegment(true);
    await setSegment(pendingSegment);
    setSavingSegment(false);
    setPendingSegment(null);
  }

  async function copyAccessUrl() {
    try {
      await navigator.clipboard.writeText(accessUrl);
      toast.success('Link de acesso copiado!');
    } catch {
      toast.error('Não foi possível copiar. Selecione o link e copie manualmente.');
    }
  }

  return (
    <div className="space-y-4">
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Store className="w-5 h-5" />
          Tipo de negócio
        </CardTitle>
        <CardDescription>
          Define a identidade, o link de acesso e quais módulos ficam disponíveis para esta empresa
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <CompanySegmentPicker value={segment} onChange={setPendingSegment} disabled={savingSegment} />
        <div className="space-y-2">
          <Label htmlFor={`access-url-${companyId}`}>Link de acesso da loja</Label>
          <div className="flex gap-2">
            <Input id={`access-url-${companyId}`} readOnly value={accessUrl} onFocus={(e) => e.currentTarget.select()} />
            <Button type="button" variant="outline" onClick={copyAccessUrl} className="gap-2 shrink-0">
              <Copy className="w-4 h-4" />
              Copiar
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>

    <AlertDialog open={!!pendingSegment} onOpenChange={(open) => { if (!open && !savingSegment) setPendingSegment(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Mudar para {COMPANY_SEGMENTS.find((item) => item.value === pendingSegment)?.label}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {pendingSegment ? segmentChangeSummary(pendingSegment) : ''}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={savingSegment}>Cancelar</AlertDialogCancel>
          <AlertDialogAction disabled={savingSegment} onClick={(e) => { e.preventDefault(); void confirmSegment(); }}>
            {savingSegment ? 'Salvando...' : 'Confirmar'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Monitor className="w-5 h-5" />
          Módulos
        </CardTitle>
        <CardDescription>
          Habilite ou desabilite módulos para esta empresa
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {AVAILABLE_MODULES.filter(module => isModuleSelectable(segment, module.name)).map(module => {
            const enabled = isModuleEnabled(module.name);
            const isPdvV2 = module.name === 'pdv_v2';
            return (
              <div 
                key={module.name} 
                className={`flex items-center justify-between p-4 border rounded-lg ${isPdvV2 ? 'border-primary/40 bg-primary/5' : ''}`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Label className="text-base font-medium">{module.label}</Label>
                    <Badge variant={enabled ? 'default' : 'secondary'}>
                      {enabled ? 'Ativo' : 'Inativo'}
                    </Badge>
                    {isPdvV2 && (
                      <Badge variant="outline" className="text-xs">Beta</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {module.description}
                  </p>
                </div>
                <Switch
                  checked={enabled}
                  onCheckedChange={(checked) => handleToggle(module.name, checked)}
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
    </div>
  );
}
