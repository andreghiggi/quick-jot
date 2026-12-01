import { AlertTriangle, Ban, CheckCircle, Clock, FileText, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const statuses = {
  rascunho: { label: 'Rascunho', icon: FileText, className: 'bg-muted text-muted-foreground border-border' },
  pendente: { label: 'Pendente', icon: Clock, className: 'bg-warning/15 text-warning-foreground border-warning/30' },
  autorizada: { label: 'Autorizada', icon: CheckCircle, className: 'bg-success/15 text-success border-success/30' },
  rejeitada: { label: 'Rejeitada', icon: XCircle, className: 'bg-destructive/15 text-destructive border-destructive/30' },
  cancelada: { label: 'Cancelada', icon: Ban, className: 'bg-muted text-muted-foreground border-border' },
  denegada: { label: 'Denegada', icon: AlertTriangle, className: 'bg-destructive/15 text-destructive border-destructive/30' },
};

export function NFeStatusBadge({ status }: { status: string }) {
  const config = statuses[status as keyof typeof statuses];
  const Icon = config?.icon || FileText;
  return <Badge variant="outline" className={`gap-1 whitespace-nowrap ${config?.className || 'bg-muted text-muted-foreground border-border'}`}><Icon className="w-3 h-3" />{config?.label || status}</Badge>;
}

export function NFeEnvironmentBadge({ environment }: { environment: string | null }) {
  return <Badge variant="outline" className="text-xs whitespace-nowrap">{environment === 'producao' ? 'Produção' : environment === 'homologacao' ? 'Homologação' : '—'}</Badge>;
}