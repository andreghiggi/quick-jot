import { CompanySegmentPicker } from '@/components/admin/CompanySegmentPicker';
import { segmentAccessUrl, type CompanySegment } from '@/lib/companySegment';
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuthContext } from '@/contexts/AuthContext';
import { BlockLicenseDialog } from '@/components/reseller/BlockLicenseDialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Building2,
  Plus,
  Loader2,
  ExternalLink,
  Search,
  Eye,
  Copy,
  EyeOff,
  Pencil,
  Lock,
  KeyRound,
} from 'lucide-react';

interface Company {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  active: boolean;
  created_at: string;
  login_email: string | null;
  initial_password: string | null;
  reseller_id: string | null;
  serial: string | null;
  license_status: string | null;
  license_block_reason: string | null;
  license_block_message: string | null;
}

export default function AdminDashboard() {
  const { impersonateCompany } = useAuthContext();
  const navigate = useNavigate();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  // Edit credentials state
  const [editCredentialsCompanyId, setEditCredentialsCompanyId] = useState<string | null>(null);
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');

  // Ativar acesso (cria/atualiza o login da loja)
  const [activateCompany, setActivateCompany] = useState<Company | null>(null);
  const [activateEmail, setActivateEmail] = useState('');
  const [activatePassword, setActivatePassword] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [isSavingCredentials, setIsSavingCredentials] = useState(false);

  // Block license dialog
  const [blockStore, setBlockStore] = useState<Company | null>(null);

  // New company form
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanySlug, setNewCompanySlug] = useState('');
  const [newCompanySegment, setNewCompanySegment] = useState<CompanySegment>('food');
  const [newCompanyPhone, setNewCompanyPhone] = useState('');
  const [newCompanyEmail, setNewCompanyEmail] = useState('');
  const [newCompanyPassword, setNewCompanyPassword] = useState('');

  useEffect(() => {
    fetchCompanies();
  }, []);

  async function fetchCompanies() {
    try {
      // Only direct companies (no reseller) — companies under resellers appear in /admin/revendedores
      const { data: companiesData, error: companiesError } = await supabase
        .from('companies')
        .select('*')
        .is('reseller_id', null)
        .order('created_at', { ascending: false });

      if (companiesError) throw companiesError;
      setCompanies((companiesData || []) as Company[]);
    } catch (error) {
      console.error('Error fetching companies:', error);
      toast.error('Erro ao carregar empresas');
    } finally {
      setLoading(false);
    }
  }

  async function handleAccessCompany(companyId: string) {
    const success = await impersonateCompany(companyId);
    if (success) {
      navigate('/');
    }
  }

  function generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  async function handleCreateCompany(e: React.FormEvent) {
    e.preventDefault();

    if (!newCompanyName.trim()) {
      toast.error('Nome da empresa é obrigatório');
      return;
    }
    if (!newCompanyEmail.trim()) {
      toast.error('E-mail de login é obrigatório');
      return;
    }
    if (newCompanyPassword.trim().length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres');
      return;
    }

    const slug = newCompanySlug.trim() || generateSlug(newCompanyName);

    setIsCreating(true);
    try {
      const { data: newCompany, error } = await supabase
        .from('companies')
        .insert({
          name: newCompanyName.trim(),
          slug,
          phone: newCompanyPhone.trim() || null,
          login_email: newCompanyEmail.trim(),
          initial_password: newCompanyPassword.trim(),
          active: true,
        } as any)
        .select()
        .single();

      if (error) throw error;

      // Grava no banco os módulos do tipo de negócio escolhido (Food é o padrão sem perfil).
      if (newCompanySegment !== 'food') {
        const { error: segmentErr } = await supabase.rpc('set_company_segment', {
          _company_id: newCompany.id,
          _segment: newCompanySegment,
        });
        if (segmentErr) {
          console.error('set_company_segment error:', segmentErr);
          toast.error('Empresa criada, mas o tipo de negócio NÃO foi gravado. Abra "Módulos" da empresa e escolha o tipo novamente.');
        } else {
          toast.info(`Link de acesso da loja: ${segmentAccessUrl(newCompanySegment)}`, { duration: 15000 });
        }
      }

      // Cria o usuário de acesso e vincula à empresa (sem isso o login nunca funciona)
      const { data: userResponse, error: userErr } = await supabase.functions.invoke(
        'create-company-user',
        {
          body: {
            company_id: newCompany.id,
            email: newCompanyEmail.trim(),
            password: newCompanyPassword.trim(),
            full_name: newCompanyName.trim(),
          },
        },
      );

      if (userErr || (userResponse as any)?.error) {
        console.error('create-company-user error:', userErr || userResponse);
        toast.error(
          'Empresa criada, mas o login NÃO foi ativado. Use "Editar credenciais" para reenviar o e-mail e a senha.',
        );
      } else {
        toast.success('Empresa criada e login ativado!');
      }

      setIsDialogOpen(false);
      setNewCompanyName('');
      setNewCompanySlug('');
      setNewCompanySegment('food');
      setNewCompanyPhone('');
      setNewCompanyEmail('');
      setNewCompanyPassword('');
      fetchCompanies();
    } catch (error: any) {
      console.error('Error creating company:', error);
      if (error.code === '23505') {
        toast.error('Já existe uma empresa com esse slug');
      } else {
        toast.error('Erro ao criar empresa');
      }
    } finally {
      setIsCreating(false);
    }
  }

  async function handleSaveCredentials() {
    if (!editCredentialsCompanyId) return;
    if (!editEmail.trim()) {
      toast.error('E-mail é obrigatório');
      return;
    }
    if (editPassword.trim() && editPassword.trim().length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres');
      return;
    }
    setIsSavingCredentials(true);
    try {
      const { error } = await supabase
        .from('companies')
        .update({
          login_email: editEmail.trim(),
          initial_password: editPassword.trim() || null,
        })
        .eq('id', editCredentialsCompanyId);
      if (error) throw error;

      if (editPassword.trim()) {
        const { data: userResponse, error: userErr } = await supabase.functions.invoke(
          'create-company-user',
          {
            body: {
              company_id: editCredentialsCompanyId,
              email: editEmail.trim(),
              password: editPassword.trim(),
              full_name: companies.find((c) => c.id === editCredentialsCompanyId)?.name || editEmail.trim(),
            },
          },
        );
        if (userErr || (userResponse as any)?.error) {
          console.error('create-company-user error:', userErr || userResponse);
          toast.error('Anotação salva, mas o acesso não foi atualizado. Tente novamente.');
          return;
        }
        toast.success('Credenciais salvas e acesso atualizado!');
      } else {
        toast.success('Credenciais salvas!');
      }

      setEditCredentialsCompanyId(null);
      setEditEmail('');
      setEditPassword('');
      fetchCompanies();
    } catch (error) {
      console.error('Error saving credentials:', error);
      toast.error('Erro ao salvar credenciais');
    } finally {
      setIsSavingCredentials(false);
    }
  }

  async function handleActivateAccess() {
    if (!activateCompany) return;
    const email = activateEmail.trim();
    const password = activatePassword.trim();
    if (!email) {
      toast.error('E-mail é obrigatório');
      return;
    }
    if (password.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres');
      return;
    }
    setIsActivating(true);
    try {
      const { data: userResponse, error: userErr } = await supabase.functions.invoke(
        'create-company-user',
        {
          body: {
            company_id: activateCompany.id,
            email,
            password,
            full_name: activateCompany.name,
          },
        },
      );

      if (userErr || (userResponse as any)?.error) {
        console.error('create-company-user error:', userErr || userResponse);
        toast.error(
          (userResponse as any)?.error || 'Não foi possível ativar o acesso. Tente novamente.',
        );
        return;
      }

      await supabase
        .from('companies')
        .update({ login_email: email, initial_password: password } as any)
        .eq('id', activateCompany.id);

      toast.success('Acesso ativado! A loja já pode entrar com esse e-mail e senha.');
      setActivateCompany(null);
      setActivateEmail('');
      setActivatePassword('');
      fetchCompanies();
    } catch (error: any) {
      console.error('Erro ao ativar acesso:', error);
      toast.error('Erro ao ativar acesso');
    } finally {
      setIsActivating(false);
    }
  }

  const filteredCompanies = companies.filter(company =>
    company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    company.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const headerActions = (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Nova Empresa</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Criar Nova Empresa</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleCreateCompany} className="space-y-4">
          <div className="space-y-2">
            <Label>Tipo de negócio *</Label>
            <CompanySegmentPicker value={newCompanySegment} onChange={setNewCompanySegment} disabled={isCreating} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="company-name">Nome da Empresa *</Label>
            <Input
              id="company-name"
              placeholder="Ex: Hamburgueria do João"
              value={newCompanyName}
              onChange={(e) => {
                setNewCompanyName(e.target.value);
                if (!newCompanySlug) {
                  setNewCompanySlug(generateSlug(e.target.value));
                }
              }}
              disabled={isCreating}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="company-slug">Slug (URL)</Label>
            <Input
              id="company-slug"
              placeholder="hamburgueria-do-joao"
              value={newCompanySlug}
              onChange={(e) => setNewCompanySlug(e.target.value)}
              disabled={isCreating}
            />
            <p className="text-xs text-muted-foreground">
              {newCompanySegment === 'varejo'
                ? `Link de acesso: ${segmentAccessUrl('varejo')}`
                : `URL do cardápio: /cardapio/${newCompanySlug || 'slug-da-empresa'}`}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="company-phone">WhatsApp</Label>
            <Input
              id="company-phone"
              placeholder="5511999999999"
              value={newCompanyPhone}
              onChange={(e) => setNewCompanyPhone(e.target.value)}
              disabled={isCreating}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="company-email">Login (E-mail) *</Label>
            <Input
              id="company-email"
              type="email"
              placeholder="loja@email.com"
              value={newCompanyEmail}
              onChange={(e) => setNewCompanyEmail(e.target.value)}
              disabled={isCreating}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="company-password">Senha Inicial * (mín. 6 caracteres)</Label>
            <Input
              id="company-password"
              placeholder="Senha inicial da loja"
              value={newCompanyPassword}
              onChange={(e) => setNewCompanyPassword(e.target.value)}
              disabled={isCreating}
            />
          </div>
          <Button type="submit" className="w-full" disabled={isCreating}>
            {isCreating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Criar Empresa
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );

  return (
    <AppLayout title="Painel Admin" actions={headerActions}>
      <div className="space-y-6">
        {/* Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total de Empresas</CardTitle>
              <Building2 className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{companies.length}</div>
              <p className="text-xs text-muted-foreground">Apenas diretas (sem revendedor)</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Empresas Ativas</CardTitle>
              <Building2 className="w-4 h-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {companies.filter(c => c.active).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Empresas Inativas</CardTitle>
              <Building2 className="w-4 h-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {companies.filter(c => !c.active).length}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Companies List */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Empresas Diretas</CardTitle>
              <CardDescription>
                Empresas cadastradas diretamente pelo admin master. Empresas de revendedores aparecem em <Link to="/admin/revendedores" className="text-primary underline">Revendedores</Link>.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar empresa..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Empresa</TableHead>
                    <TableHead>Criação</TableHead>
                    <TableHead>Login / Senha</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCompanies.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Nenhuma empresa direta encontrada
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCompanies.map((comp) => (
                      <TableRow key={comp.id}>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{comp.name}</span>
                            <span className="text-xs text-muted-foreground">{comp.slug}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(comp.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                          </span>
                        </TableCell>
                        <TableCell>
                          {comp.login_email ? (
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1">
                                <span className="text-xs font-mono">{comp.login_email}</span>
                                <button onClick={() => { navigator.clipboard.writeText(comp.login_email!); toast.success('Email copiado!'); }} className="text-muted-foreground hover:text-foreground">
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                              {comp.initial_password ? (
                                <div className="flex items-center gap-1">
                                  <span className="text-xs font-mono">
                                    {visiblePasswords[comp.id] ? comp.initial_password : '••••••••'}
                                  </span>
                                  <button onClick={() => setVisiblePasswords(prev => ({ ...prev, [comp.id]: !prev[comp.id] }))} className="text-muted-foreground hover:text-foreground">
                                    {visiblePasswords[comp.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                  </button>
                                  <button onClick={() => { navigator.clipboard.writeText(comp.initial_password!); toast.success('Senha copiada!'); }} className="text-muted-foreground hover:text-foreground">
                                    <Copy className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <span className="text-xs text-muted-foreground italic">Senha definida pelo usuário</span>
                                  <button
                                    onClick={() => {
                                      setEditCredentialsCompanyId(comp.id);
                                      setEditEmail(comp.login_email || '');
                                      setEditPassword('');
                                    }}
                                    className="text-muted-foreground hover:text-foreground"
                                    title="Anotar senha"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1 text-xs"
                              onClick={() => {
                                setEditCredentialsCompanyId(comp.id);
                                setEditEmail('');
                                setEditPassword('');
                              }}
                            >
                              <Pencil className="w-3 h-3" />
                              Editar credenciais
                            </Button>
                          )}
                        </TableCell>
                        <TableCell>
                          {comp.license_status === 'canceled' ? (
                            <Badge variant="destructive">Cancelada</Badge>
                          ) : comp.license_status === 'blocked' ? (
                            <Badge variant="destructive">Bloqueada</Badge>
                          ) : (
                            <Badge variant={comp.active ? 'default' : 'secondary'}>
                              {comp.active ? 'Ativa' : 'Inativa'}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2 flex-wrap">
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1"
                              title="Criar ou atualizar o login desta loja"
                              onClick={() => {
                                setActivateCompany(comp);
                                setActivateEmail(comp.login_email || '');
                                setActivatePassword('');
                              }}
                            >
                              <KeyRound className="w-3 h-3" />
                              Ativar acesso
                            </Button>
                            <Link to={`/admin/empresa/${comp.id}/modulos`}>
                              <Button variant="outline" size="sm" className="gap-1">
                                <ExternalLink className="w-3 h-3" />
                                Módulos
                              </Button>
                            </Link>
                            <Button
                              variant={comp.license_status === 'blocked' ? 'default' : 'outline'}
                              size="sm"
                              className="gap-1"
                              onClick={() => setBlockStore(comp)}
                              title="Bloquear/liberar licença"
                            >
                              <Lock className="w-3 h-3" />
                              {comp.license_status === 'blocked' ? 'Bloqueada' : 'Bloquear'}
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              className="gap-1"
                              onClick={() => handleAccessCompany(comp.id)}
                            >
                              <Eye className="w-3 h-3" />
                              Acessar
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Credentials Dialog */}
      <Dialog open={!!editCredentialsCompanyId} onOpenChange={(open) => { if (!open) setEditCredentialsCompanyId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editEmail ? 'Anotar Senha' : 'Editar Credenciais'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {!editEmail ? (
              <div className="space-y-2">
                <Label htmlFor="edit-email">Login (E-mail) *</Label>
                <Input
                  id="edit-email"
                  type="email"
                  placeholder="loja@email.com"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  disabled={isSavingCredentials}
                />
              </div>
            ) : (
              <div className="space-y-1">
                <Label>Login (E-mail)</Label>
                <p className="text-sm font-mono bg-muted px-3 py-2 rounded-md">{editEmail}</p>
                <p className="text-xs text-muted-foreground">Email obtido automaticamente do cadastro do usuário</p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="edit-password">Senha Inicial (anotação)</Label>
              <Input
                id="edit-password"
                placeholder="Anotar a senha inicial da loja"
                value={editPassword}
                onChange={(e) => setEditPassword(e.target.value)}
                disabled={isSavingCredentials}
              />
              <p className="text-xs text-muted-foreground">
                Senha definida pelo usuário no cadastro — este campo é apenas para anotação do admin
              </p>
            </div>
            <Button onClick={handleSaveCredentials} className="w-full" disabled={isSavingCredentials}>
              {isSavingCredentials ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Salvar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Ativar acesso */}
      <Dialog open={!!activateCompany} onOpenChange={(open) => { if (!open) setActivateCompany(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ativar acesso — {activateCompany?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="activate-email">Login (E-mail) *</Label>
              <Input
                id="activate-email"
                type="email"
                placeholder="loja@email.com"
                value={activateEmail}
                onChange={(e) => setActivateEmail(e.target.value)}
                disabled={isActivating}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="activate-password">Senha * (mínimo 6 caracteres)</Label>
              <Input
                id="activate-password"
                type="text"
                placeholder="Senha de entrada da loja"
                value={activatePassword}
                onChange={(e) => setActivatePassword(e.target.value)}
                disabled={isActivating}
              />
              <p className="text-xs text-muted-foreground">
                Cria a conta de entrada desta loja. Se o e-mail já existir, apenas a senha é atualizada.
              </p>
            </div>
            <Button onClick={handleActivateAccess} className="w-full" disabled={isActivating}>
              {isActivating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Ativar acesso
            </Button>
          </div>
        </DialogContent>
      </Dialog>


      <BlockLicenseDialog
        open={!!blockStore}
        onClose={() => setBlockStore(null)}
        store={blockStore ? {
          id: blockStore.id,
          name: blockStore.name,
          serial: blockStore.serial,
          license_status: blockStore.license_status,
          license_block_reason: blockStore.license_block_reason,
          license_block_message: blockStore.license_block_message,
        } : null}
        onSaved={fetchCompanies}
      />
    </AppLayout>
  );
}
