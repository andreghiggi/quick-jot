import { useState, useMemo, useEffect, useRef } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuthContext } from '@/contexts/AuthContext';
import { useTables, TableStatus } from '@/hooks/useTables';
import { useTabs, Tab } from '@/hooks/useTabs';
import { useProducts } from '@/hooks/useProducts';
import { useCategories } from '@/hooks/useCategories';
import { useOptionalGroups, OptionalGroup } from '@/hooks/useOptionalGroups';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { PDVOptionalsDialog } from '@/components/pdv/PDVOptionalsDialog';
import { PDVV2CategoryBrowser } from '@/components/pdv-v2/PDVV2CategoryBrowser';
import { supabase } from '@/integrations/supabase/client';
import { enqueueProductionByStation } from '@/utils/printRouting';
import { computeReadyOffsetMinutes } from '@/utils/estimatedReadyOffset';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { 
  Plus, 
  Minus,
  Users, 
  Loader2,
  Table as TableIcon,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
  ClipboardList,
  Printer,
  ChevronUp,
  ChevronDown,
  Pencil,
  MessageSquare,
  ArrowLeftRight
} from 'lucide-react';
import { toast } from 'sonner';
import { useComandaCards } from '@/hooks/useComandaCards';
import { useNumberedTables } from '@/hooks/useNumberedTables';
import { ComandaNumberInput } from '@/components/comanda/ComandaNumberInput';
import { formatComandaNumber } from '@/utils/comandaCode';

export default function Waiter() {
  const { company, user, profile } = useAuthContext();
  const { tables, updateTableStatus } = useTables({ companyId: company?.id });
  const { 
    openTabs, 
    loading: loadingTabs, 
    createTab, 
    addMultipleItemsToTab,
    removeItemFromTab,
    getTabTotal,
    addItemToTab,
    deleteTab,
    openComandaTab
  } = useTabs({ companyId: company?.id });
  const { products, loading: loadingProducts } = useProducts({ companyId: company?.id });
  const { categories } = useCategories({ companyId: company?.id });
  const { groups: optionalGroups } = useOptionalGroups({ companyId: company?.id });
  const { settings: storeSettings } = useStoreSettings({ companyId: company?.id });

  const [activeView, setActiveView] = useState<'tables' | 'tabs'>('tables');
  const [selectedTab, setSelectedTab] = useState<Tab | null>(null);
  const [newTabDialogOpen, setNewTabDialogOpen] = useState(false);
  const [addItemDialogOpen, setAddItemDialogOpen] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [manualTabNumber, setManualTabNumber] = useState('');
  const [tabNotes, setTabNotes] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    notes: string;
  }>>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [optionalsDialogProduct, setOptionalsDialogProduct] = useState<typeof products[0] | null>(null);
  const [optionalsDialogGroups, setOptionalsDialogGroups] = useState<OptionalGroup[]>([]);
  const cartEndRef = useRef<HTMLDivElement>(null);

  // ISOLAMENTO: essa tela customizada (post-add sheet, layout do carrinho,
  // etc.) e so pro i9 — estava fixo em "true" e valia pra TODAS as lojas
  // que usam Garcom, escondendo o botao "Finalizar e Imprimir" padrao de
  // todo mundo. Corrigido pra checar a loja de verdade.
  const I9_COMPANY_ID = '8c9e7a0e-dbb6-49b9-8344-c23155a71164';
  const isI9 = company?.id === I9_COMPANY_ID;
  // Catálogo moderno no "Adicionar Itens" — padrão para todas as lojas.
  const useModernWaiterCatalog = true;

  // Modo comanda individual (cartões) — só lojas liberadas + opção ligada.
  const comandaCards = useComandaCards(company?.id);
  const [comandaTable, setComandaTable] = useState<typeof tables[0] | null>(null);
  const [comandaBusy, setComandaBusy] = useState(false);
  // "Usar mesas numeradas" — irmão do toggle acima. Com os dois ligados,
  // clicar numa mesa pergunta se é mesa normal ou comanda com cartão.
  const numberedTables = useNumberedTables(company?.id);
  // I9: só comandas ligado (mesas desligado) → garçom informa só o número da comanda.
  const comandaOnly = comandaCards.active && numberedTables.allowed && !numberedTables.enabled;
  const [comandaNoTableOpen, setComandaNoTableOpen] = useState(false);
  // Mesas + comandas ligadas: "Nova Comanda" primeiro exige escolher a mesa.
  const [pickTableOpen, setPickTableOpen] = useState(false);

  async function handleComandaNumber(n: number) {
    if (!user?.id) return;
    if (!comandaTable && !comandaNoTableOpen) return;
    // Mesas + comandas ligadas: mesa obrigatória.
    if (!comandaOnly && !comandaTable) {
      toast.error('Selecione a mesa antes de informar a comanda.');
      return;
    }
    setComandaBusy(true);
    try {
      const tab = await openComandaTab({
        comandaNumber: n,
        tableId: comandaTable?.id ?? null,
        tableNumber: comandaTable?.number ?? null,
        userId: user.id,
        userName: profile?.full_name || 'Garçom',
        confirmTransfer: (from) =>
          window.confirm(`A comanda ${formatComandaNumber(n)} está aberta na Mesa ${from ?? '?'}. Transferir para a Mesa ${comandaTable?.number}?`),
      });
      if (tab) {
        setSelectedTab(tab);
        setComandaTable(null);
        setComandaNoTableOpen(false);
      }
    } finally {
      setComandaBusy(false);
    }
  }

  // i9: animated badge counter
  const [cartBounce, setCartBounce] = useState(false);
  const prevCartLength = useRef(cart.length);

  // i9: separate cart sheet
  const [i9CartOpen, setI9CartOpen] = useState(false);

  // Trocar de mesa
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [transferTargetTableId, setTransferTargetTableId] = useState<string>('');
  const [transferring, setTransferring] = useState(false);

  async function handleTransferTable() {
    if (!selectedTab || !transferTargetTableId) return;
    const fromTableId = selectedTab.table_id;
    const fromTableNumber = selectedTab.table?.number;
    const toTable = tables.find(t => t.id === transferTargetTableId);
    if (!toTable) {
      toast.error('Mesa destino não encontrada');
      return;
    }
    setTransferring(true);
    try {
      const who = profile?.full_name || profile?.email || 'garçom';
      const newEntry = {
        from_table_number: fromTableNumber ?? null,
        to_table_number: toTable.number,
        at: new Date().toISOString(),
        by_name: who,
      };
      const existingLog = Array.isArray(selectedTab.transfer_log) ? selectedTab.transfer_log : [];
      const newLog = [...existingLog, newEntry];

      // 1. tabs: muda table_id e adiciona entrada no transfer_log (mantém notes intocado)
      const { error: tabErr } = await supabase
        .from('tabs')
        .update({ table_id: transferTargetTableId, transfer_log: newLog as any })
        .eq('id', selectedTab.id);
      if (tabErr) throw tabErr;

      // 2. mesa origem -> available
      if (fromTableId) {
        await supabase.from('tables').update({ status: 'available' }).eq('id', fromTableId);
      }
      // 3. mesa destino -> occupied
      await supabase.from('tables').update({ status: 'occupied' }).eq('id', transferTargetTableId);

      toast.success(`Comanda movida para Mesa ${toTable.number}`);
      setTransferDialogOpen(false);
      setTransferTargetTableId('');
      setSelectedTab(null);
    } catch (err: any) {
      console.error('Erro ao transferir mesa:', err);
      toast.error(err?.message || 'Erro ao transferir mesa');
    } finally {
      setTransferring(false);
    }
  }

  useEffect(() => {
    if (isI9 && cart.length > prevCartLength.current) {
      setCartBounce(true);
      const t = setTimeout(() => setCartBounce(false), 300);
      return () => clearTimeout(t);
    }
    prevCartLength.current = cart.length;
  }, [cart.length, isI9]);

  // i9: collapsible cart
  const [cartCollapsed, setCartCollapsed] = useState(true);

  // i9: expand notes per item
  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(new Set());
  // i9: post-add confirmation sheet
  const [i9PostAddOpen, setI9PostAddOpen] = useState(false);

  // Auto-scroll cart to show the last added item
  useEffect(() => {
    if (cart.length > 0 && cartEndRef.current) {
      cartEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [cart.length]);

  const filteredProducts = useMemo(() => {
    const hiddenWaiterCategoryNames = new Set(
      categories.filter(c => c.waiterItem === false).map(c => c.name)
    );
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
      return (
        matchesSearch &&
        matchesCategory &&
        p.active &&
        p.waiterItem !== false &&
        !hiddenWaiterCategoryNames.has(p.category)
      );
    });
  }, [products, searchTerm, selectedCategory, categories]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-500';
      case 'occupied': return 'bg-red-500';
      case 'reserved': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'available': return 'Disponível';
      case 'occupied': return 'Ocupada';
      case 'reserved': return 'Reservada';
      default: return status;
    }
  };

  // Fluxo clássico de mesa (sem comanda com cartão): abre a comanda já
  // existente da mesa, ou o diálogo de nova comanda.
  const openNormalTableFlow = (table: typeof tables[0]) => {
    // Guard anti-duplicação: SEMPRE checa se já existe comanda aberta
    // para esta mesa (pode ter sido criada via QR Mesa e o status local
    // ainda não foi atualizado pelo realtime). Se houver, abre a
    // comanda existente em vez de oferecer criar nova.
    const existingTab = openTabs.find(t => t.table_id === table.id);
    if (existingTab) {
      setSelectedTab(existingTab);
      return;
    }

    if (table.status === 'available' || table.status === 'occupied') {
      // Sem comanda aberta encontrada — abre diálogo para criar nova
      setSelectedTableId(table.id);
      setNewTabDialogOpen(true);
    } else if (table.status === 'reserved') {
      // Ask if want to open or cancel reservation
      setSelectedTableId(table.id);
      setNewTabDialogOpen(true);
    }
  };

  const handleTableClick = (table: typeof tables[0]) => {
    if (comandaOnly) {
      // Só comandas: não usa mesa, pede apenas o número do cartão.
      setComandaNoTableOpen(true);
      return;
    }
    if (comandaCards.active) {
      // Comandas ligadas (com mesas): mesa + número da comanda obrigatórios.
      setComandaTable(table);
      return;
    }
    openNormalTableFlow(table);
  };

  const handleCreateTab = async () => {
    if (!user?.id) return;
    // I9: comandas numeradas ligadas → só abre pelo fluxo que exige o cartão.
    if (comandaCards.active) {
      toast.error('Informe a mesa e o número da comanda.');
      return;
    }
    // I9: só mesas numeradas → mesa obrigatória.
    if (numberedTables.active && !selectedTableId) {
      toast.error('Selecione a mesa para abrir a comanda.');
      return;
    }


    setIsProcessing(true);
    const newTab = await createTab({
      tableId: selectedTableId || undefined,
      customerName: customerName || undefined,
      notes: tabNotes || undefined,
      userId: user.id,
      manualTabNumber: manualTabNumber ? parseInt(manualTabNumber) : undefined,
      // Comanda individual ativa (só lojas liberadas, ex.: i9): o número do
      // cartão físico digitado aqui também fica encontrável pela cobrança
      // por comanda, sem precisar passar pelo fluxo separado.
      comandaCardsActive: comandaCards.active,
    });

    if (newTab) {
      setSelectedTab(newTab);
    }

    setIsProcessing(false);
    setNewTabDialogOpen(false);
    setSelectedTableId('');
    setCustomerName('');
    setManualTabNumber('');
    setTabNotes('');
  };

  // Build category name→id map for optional group matching
  const categoryIdByName = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach(c => { map[c.name] = c.id; });
    return map;
  }, [categories]);

  const handleAddToCart = (product: typeof products[0]) => {
    // Check if product has optional groups (match by product ID or category ID)
    const catId = categoryIdByName[product.category];
    const productGroups = optionalGroups.filter(g =>
      g.active && (g.productIds.includes(product.id) || (catId && g.categoryIds.includes(catId)))
    );

    // Produtos antigos usam "adicionais" por produto (tabela product_optionals,
    // ex.: Bacon Extra/Queijo Extra), sistema separado dos grupos acima — mesmo
    // que o Pedido Express já consulta. Sem isso, esses adicionais não apareciam
    // aqui na comanda. Vira um grupo sintético pra reusar o diálogo existente.
    const legacyOptionals = (product.optionals || []).filter(o => o.active);
    const allGroups = legacyOptionals.length > 0
      ? [
          ...productGroups,
          {
            id: `legacy-${product.id}`,
            companyId: company?.id || '',
            name: 'Adicionais',
            minSelect: 0,
            maxSelect: 0,
            active: true,
            displayOrder: 0,
            layout: 'vertical' as const,
            items: legacyOptionals.map((o, idx) => ({
              id: o.id,
              groupId: `legacy-${product.id}`,
              name: o.name,
              price: o.price,
              active: o.active,
              displayOrder: idx,
            })),
            categoryIds: [],
            productIds: [product.id],
            productOverrides: [],
            maxQuantityPerItem: 1,
            waiterOnly: false,
            sectionOrder: [],
          },
        ]
      : productGroups;

    if (allGroups.length > 0) {
      setOptionalsDialogProduct(product);
      setOptionalsDialogGroups(allGroups);
      return;
    }

    if (isI9) {
      // i9: sempre abre o diálogo (mesmo sem opcionais) para escolher qtd/observação,
      // igual ao cardápio online.
      setOptionalsDialogProduct(product);
      setOptionalsDialogGroups([]);
      return;
    }

    addSimpleToCart(product.id, product.name, product.price);
  };

  const addSimpleToCart = (productId: string, productName: string, unitPrice: number) => {
    const existing = cart.find(item => item.productId === productId && item.productName === productName);
    if (existing) {
      setCart(cart.map(item => 
        item.productId === productId && item.productName === productName
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        productId,
        productName,
        quantity: 1,
        unitPrice,
        notes: ''
      }]);
    }
  };

  const handleOptionalsAddToCart = (items: Array<{
    product_id: string | null;
    product_name: string;
    quantity: number;
    unit_price: number;
  }>) => {
    for (const item of items) {
      setCart(prev => [...prev, {
        productId: item.product_id || '',
        productName: item.product_name,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        notes: ''
      }]);
    }
    setOptionalsDialogProduct(null);
    setOptionalsDialogGroups([]);
    if (isI9) setI9PostAddOpen(true);
  };

  const handleUpdateCartQuantity = (productId: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.productId === productId) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : item;
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  const handleUpdateCartNotes = (productId: string, notes: string) => {
    setCart(cart.map(item => 
      item.productId === productId ? { ...item, notes } : item
    ));
  };

  const handleConfirmItems = async (shouldPrint: boolean = false) => {
    if (!selectedTab || !user?.id || cart.length === 0) {
      toast.error('Selecione uma comanda primeiro');
      return;
    }

    setIsProcessing(true);
    try {
      const itemsToAdd = cart.map(item => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        notes: item.notes,
        userId: user.id
      }));

      await addMultipleItemsToTab(selectedTab.id, itemsToAdd);

      if (shouldPrint && company?.id) {
        const routableItems = cart.map((item) => {
          const m = item.productName.match(/^(.*?)\s*\[(.+)\]\s*$/);
          const cleanName = m ? m[1].trim() : item.productName;
          const extractedObs = m ? m[2].trim() : '';
          const mergedNotes = [item.notes, extractedObs].filter(Boolean).join(' | ') || undefined;
          const product = products.find((p) => p.id === item.productId);
          const categoryId = product ? categoryIdByName[product.category] : undefined;
          return {
            productName: cleanName,
            quantity: item.quantity,
            notes: mergedNotes,
            categoryId: categoryId ?? null,
            subcategoryId: (product as any)?.subcategoryId ?? null,
          };
        });

        try {
          await enqueueProductionByStation({
            companyId: company.id,
            items: routableItems,
            labelPrefix: `Comanda #${selectedTab.tab_number}`,
            ticketBase: {
              tabNumber: selectedTab.tab_number,
              tableNumber: selectedTab.table?.number,
              customerName: selectedTab.customer_name,
              // Padrão comanda de mesa: sem faixa ">> PEDIDO MESA <<" e sem "Pronto até".
              createdAt: new Date(),
              paperSize: storeSettings.printerPaperSize,
              layout: storeSettings.printLayout,
              companyId: company.id,
              showReadyTime: false,
            },
          });
          toast.success('Pedido enviado para impressão!');
        } catch (printError: any) {
          console.error('Print queue error:', printError);
          const detail = printError?.message || printError?.details || '';
          toast.error(detail ? `Erro ao enviar para impressão: ${detail}` : 'Erro ao enviar para impressão');
        }
      } else {
        toast.success(`Itens adicionados à Comanda #${selectedTab.tab_number}!`);
      }

      setCart([]);
      setAddItemDialogOpen(false);
      // Finalizar e Imprimir: fecha também a tela da comanda e volta pro
      // início do Garçom. Sem isso, a comanda reaparecia sozinha (o dialog
      // dela só fica escondido enquanto addItemDialogOpen é true, não fechado).
      if (shouldPrint) setSelectedTab(null);
    } catch (error) {
      toast.error('Erro ao adicionar itens');
    } finally {
      setIsProcessing(false);
    }
  };

  // Keep selectedTab in sync with openTabs
  useEffect(() => {
    if (selectedTab) {
      const updatedTab = openTabs.find(t => t.id === selectedTab.id);
      if (updatedTab) {
        setSelectedTab(updatedTab);
      }
    }
  }, [openTabs]);

  const cartTotal = cart.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

  const loading = loadingTabs || loadingProducts;

  if (loading) {
    return (
      <AppLayout title="Garçom">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout 
      title="Garçom"
      actions={
        <Button onClick={() => { if (comandaOnly) { setComandaNoTableOpen(true); return; } if (comandaCards.active) { setPickTableOpen(true); return; } setSelectedTableId(''); setNewTabDialogOpen(true); }} className="gap-2">
          <Plus className="w-4 h-4" />
          Nova Comanda
        </Button>
      }
    >
      <div className="space-y-4">
        {/* View Toggle */}
        <Tabs value={activeView} onValueChange={(v) => setActiveView(v as 'tables' | 'tabs')}>
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="tables" className="gap-2">
              <TableIcon className="w-4 h-4" />
              Mesas
            </TabsTrigger>
            <TabsTrigger value="tabs" className="gap-2">
              <Receipt className="w-4 h-4" />
              Comandas ({openTabs.length})
            </TabsTrigger>
          </TabsList>

          {/* Tables View */}
          <TabsContent value="tables" className="mt-4">
            {tables.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <TableIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">Nenhuma mesa configurada</h3>
                  <p className="text-muted-foreground">
                    Configure as mesas no menu Configurações &gt; Mesas
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {tables.map((table) => (
                  <Card 
                    key={table.id} 
                    className={`cursor-pointer hover:shadow-md transition-shadow ${
                      table.status === 'available' ? 'border-green-500/50' :
                      table.status === 'occupied' ? 'border-red-500/50' :
                      'border-yellow-500/50'
                    }`}
                    onClick={() => handleTableClick(table)}
                  >
                    <CardContent className="p-4 text-center">
                      <div className={`w-3 h-3 rounded-full ${getStatusColor(table.status)} mx-auto mb-2`} />
                      <p className="text-xl font-bold mb-1">{table.number}</p>
                      <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                        <Users className="w-3 h-3" />
                        {table.capacity}
                      </p>
                      <Badge 
                        variant={table.status === 'available' ? 'default' : 'secondary'} 
                        className="mt-2 text-xs"
                      >
                        {getStatusLabel(table.status)}
                      </Badge>
                      {isI9 && table.status === 'occupied' && (() => {
                        const tab = openTabs.find(t => t.table_id === table.id);
                        if (!tab) return null;
                        const total = getTabTotal(tab);
                        return (
                          <p className="text-xs font-bold text-green-600 mt-1">
                            R$ {total.toFixed(2).replace('.', ',')}
                          </p>
                        );
                      })()}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Tabs View */}
          <TabsContent value="tabs" className="mt-4">
            {openTabs.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Receipt className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">Nenhuma comanda aberta</h3>
                  <p className="text-muted-foreground mb-4">
                    Clique em uma mesa disponível ou crie uma nova comanda
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {openTabs.map((tab) => (
                  <Card 
                    key={tab.id} 
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => setSelectedTab(tab)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">
                          Comanda #{tab.tab_number}
                        </CardTitle>
                        {tab.table && (
                          <Badge variant="outline">
                            Mesa {tab.table.number}
                          </Badge>
                        )}
                      </div>
                      {tab.customer_name && (
                        <p className="text-sm text-muted-foreground">{tab.customer_name}</p>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                          {tab.items?.length || 0} itens
                        </span>
                        <span className="font-bold text-lg">
                          R$ {getTabTotal(tab).toFixed(2)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Mesas + comandas (I9): escolher a mesa primeiro; depois exige o cartão */}
      <Dialog open={pickTableOpen} onOpenChange={setPickTableOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Comanda — escolha a mesa</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Mesa e número da comanda são obrigatórios.</p>
          <div className="grid grid-cols-4 gap-2 py-2 max-h-[50dvh] overflow-y-auto">
            {tables.map((t) => (
              <Button key={t.id} variant="outline" onClick={() => { setPickTableOpen(false); setComandaTable(t); }}>
                {t.number}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Só comandas (I9): pede apenas o número do cartão, sem mesa */}
      <Dialog open={comandaNoTableOpen} onOpenChange={setComandaNoTableOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Comanda</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Digite ou leia o número da comanda</Label>
            <ComandaNumberInput onSubmit={handleComandaNumber} showCamera autoFocus disabled={comandaBusy} submitLabel="Abrir" />
          </div>
        </DialogContent>
      </Dialog>

      {/* Comanda individual: pede o número do cartão da mesa */}
      <Dialog open={!!comandaTable} onOpenChange={(o) => !o && setComandaTable(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mesa {comandaTable?.number} — Comanda</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Digite ou leia o número do cartão</Label>
              <ComandaNumberInput onSubmit={handleComandaNumber} showCamera autoFocus disabled={comandaBusy} submitLabel="Abrir" />
            </div>
            {comandaTable && openTabs.filter((t) => t.table_id === comandaTable.id && t.comanda_number != null).length > 0 && (
              <div className="space-y-2">
                <Label>Comandas abertas nesta mesa</Label>
                <div className="flex flex-wrap gap-2">
                  {openTabs
                    .filter((t) => t.table_id === comandaTable.id && t.comanda_number != null)
                    .map((t) => (
                      <Button key={t.id} variant="outline" size="sm" onClick={() => { setSelectedTab(t); setComandaTable(null); }}>
                        {formatComandaNumber(t.comanda_number!)} · R$ {getTabTotal(t).toFixed(2).replace('.', ',')}
                      </Button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* New Tab Dialog */}
      <Dialog open={newTabDialogOpen} onOpenChange={setNewTabDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Comanda</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nº da Comanda (opcional)</Label>
              <Input
                type="number"
                value={manualTabNumber}
                onChange={(e) => setManualTabNumber(e.target.value)}
                placeholder="Deixe vazio para gerar automático"
                min="1"
              />
              <p className="text-xs text-muted-foreground">
                Se não informar, será gerado automaticamente
              </p>
            </div>

            <div className="space-y-2">
              <Label>Mesa (opcional)</Label>
              <Select value={selectedTableId || "none"} onValueChange={(val) => setSelectedTableId(val === "none" ? "" : val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma mesa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem mesa</SelectItem>
                  {tables.filter(t => t.status === 'available' || t.status === 'reserved').map((table) => (
                    <SelectItem key={table.id} value={table.id}>
                      Mesa {table.number} - {getStatusLabel(table.status)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Nome do cliente (opcional)</Label>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ex: João Silva"
              />
            </div>

            <div className="space-y-2">
              <Label>Observações (opcional)</Label>
              <Textarea
                value={tabNotes}
                onChange={(e) => setTabNotes(e.target.value)}
                placeholder="Observações da comanda..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewTabDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreateTab} disabled={isProcessing}>
              {isProcessing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Criar Comanda
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Selected Tab Details */}
      <Dialog open={!!selectedTab && !addItemDialogOpen} onOpenChange={() => setSelectedTab(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5" />
                Comanda #{selectedTab?.tab_number}
              </span>
              {selectedTab?.table && (
                <Badge variant="outline">Mesa {selectedTab.table.number}</Badge>
              )}
            </DialogTitle>
            {selectedTab?.customer_name && (
              <p className="text-sm text-muted-foreground">{selectedTab.customer_name}</p>
            )}
          </DialogHeader>

          <div className="flex-1 overflow-y-auto -mx-6 px-6">
            <div className="space-y-4 py-4">
              {/* Histórico de transferências de mesa */}
              {Array.isArray(selectedTab?.transfer_log) && selectedTab.transfer_log.length > 0 && (
                <div className="rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Histórico de mesas
                  </div>
                  <ul className="text-xs text-amber-900 dark:text-amber-200 space-y-0.5">
                    {selectedTab.transfer_log.map((entry, idx) => {
                      const when = new Date(entry.at).toLocaleString('pt-BR', {
                        timeZone: 'America/Sao_Paulo',
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      return (
                        <li key={idx}>
                          Mesa {entry.from_table_number ?? '?'} → Mesa {entry.to_table_number}
                          <span className="text-amber-700/80 dark:text-amber-300/70"> · {when} · {entry.by_name}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Items List */}
              {selectedTab?.items && selectedTab.items.length > 0 ? (
                <div className="space-y-2">
                  {selectedTab.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 bg-muted rounded-lg"
                    >
                      <div className="flex-1">
                        {isI9 && item.product_name.includes('(') ? (() => {
                          const match = item.product_name.match(/^(.+?)\s*\((.+)\)$/);
                          if (match) {
                            return (
                              <>
                                <p className="font-bold">{match[1]}</p>
                                <p className="text-xs text-muted-foreground">+ {match[2]}</p>
                              </>
                            );
                          }
                          return <p className="font-medium">{item.product_name}</p>;
                        })() : (
                          <p className="font-medium">{item.product_name}</p>
                        )}
                        <p className="text-sm text-muted-foreground">
                          {item.quantity}x R$ {item.unit_price.toFixed(2)}
                        </p>
                        {item.notes && (
                          <p className="text-xs text-muted-foreground italic">{item.notes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">R$ {item.total_price.toFixed(2)}</span>
                        {isI9 && (
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={(e) => {
                              e.stopPropagation();
                              const product = products.find(p => p.id === item.product_id);
                              if (!product) {
                                toast.error('Produto não encontrado no cardápio');
                                return;
                              }
                             setAddItemDialogOpen(true);
                              handleAddToCart(product);
                            }}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhum item na comanda
                </div>
              )}
            </div>
          </div>

          <div className="border-t pt-4 space-y-4">
            <div className="flex items-center justify-between text-lg font-bold">
              <span>Total</span>
              <span>R$ {selectedTab ? getTabTotal(selectedTab).toFixed(2) : '0.00'}</span>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="flex-1 gap-2"
                onClick={() => setAddItemDialogOpen(true)}
              >
                <Plus className="w-4 h-4" />
                Adicionar Itens
              </Button>
              {selectedTab?.table_id && selectedTab?.status === 'open' && (
                <Button
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={() => { setTransferTargetTableId(''); setTransferDialogOpen(true); }}
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  Trocar de mesa
                </Button>
              )}
            </div>
            {selectedTab && (selectedTab.items?.length || 0) === 0 && getTabTotal(selectedTab) === 0 && (
              <Button
                variant="destructive"
                className="w-full gap-2"
                onClick={async () => {
                  if (!selectedTab) return;
                  if (!window.confirm(`Excluir a Comanda #${selectedTab.tab_number}? Esta ação não pode ser desfeita.`)) return;
                  const ok = await deleteTab(selectedTab.id);
                  if (ok) setSelectedTab(null);
                }}
              >
                <Trash2 className="w-4 h-4" />
                Excluir comanda
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Items Dialog */}
      {/* Catálogo moderno (cards com foto) é o padrão do Garçom para TODAS as lojas. */}
      {useModernWaiterCatalog ? (
        <>
          {/* i9: Full-screen menu Sheet */}
          <Sheet open={addItemDialogOpen} onOpenChange={(open) => { setAddItemDialogOpen(open); if (!open) setI9CartOpen(false); }}>
            <SheetContent
              side="bottom"
              className="h-[100dvh] flex flex-col p-0 rounded-none"
              onOpenAutoFocus={(e) => e.preventDefault()}
              onPointerDownOutside={(e) => e.preventDefault()}
              onInteractOutside={(e) => e.preventDefault()}
            >
              <SheetHeader className="p-4 pb-2 shrink-0 border-b">
                <SheetTitle className="flex items-center gap-2 text-base">
                  <ClipboardList className="w-5 h-5" />
                  {selectedTab && (
                    <>
                      Comanda #{selectedTab.tab_number}
                      {selectedTab.table && (
                        <Badge variant="outline" className="ml-1">Mesa {selectedTab.table.number}</Badge>
                      )}
                    </>
                  )}
                </SheetTitle>
              </SheetHeader>

              <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden" style={{ scrollbarGutter: 'stable' }}>
                <PDVV2CategoryBrowser
                  companyId={company?.id}
                  pdvOnly={true}
                  waiterOnly={true}
                  onProductSelect={handleAddToCart}
                  maxHeightClassName="max-h-full"
                />
              </div>

              {/* Floating bar */}
              {cart.length > 0 && (
                <div
                  className="shrink-0 border-t bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between cursor-pointer active:opacity-90"
                  onClick={() => setI9CartOpen(true)}
                >
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5" />
                    <span className="font-bold text-sm">
                      {cart.reduce((s, i) => s + i.quantity, 0)} {cart.reduce((s, i) => s + i.quantity, 0) === 1 ? 'item' : 'itens'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold">R$ {cartTotal.toFixed(2).replace('.', ',')}</span>
                    <Badge variant="secondary" className="text-xs">Ver carrinho</Badge>
                  </div>
                </div>
              )}
            </SheetContent>
          </Sheet>

          {/* i9: Cart Sheet */}
          <Sheet open={i9CartOpen} onOpenChange={setI9CartOpen}>
            <SheetContent side="bottom" className="h-[85dvh] flex flex-col p-0 rounded-t-2xl">
              <SheetHeader className="p-4 pb-2 shrink-0 border-b">
                <SheetTitle className="text-base">Revisar pedido</SheetTitle>
              </SheetHeader>

              <ScrollArea className="flex-1 min-h-0">
                <div className="space-y-2 p-4">
                  {cart.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">Carrinho vazio</p>
                  ) : (
                    cart.map((item) => (
                      <div key={item.productId} className="bg-muted rounded-lg p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-bold truncate flex-1">{item.productName}</p>
                          <Button variant="ghost" size="icon" className="h-12 w-12 shrink-0" onClick={() => handleRemoveFromCart(item.productId)}>
                            <Trash2 className="w-5 h-5" />
                          </Button>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Button variant="outline" size="icon" className="h-12 w-12" onClick={() => handleUpdateCartQuantity(item.productId, -1)}>
                              <Minus className="w-5 h-5" />
                            </Button>
                            <span className="w-8 text-center text-base font-bold">{item.quantity}</span>
                            <Button variant="outline" size="icon" className="h-12 w-12" onClick={() => handleUpdateCartQuantity(item.productId, 1)}>
                              <Plus className="w-5 h-5" />
                            </Button>
                          </div>
                          <span className="text-sm font-bold">
                            R$ {(item.quantity * item.unitPrice).toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                        {/* Compact notes */}
                        {item.notes || expandedNotes.has(item.productId) ? (
                          expandedNotes.has(item.productId) ? (
                            <Textarea
                              placeholder="Observação do item..."
                              value={item.notes}
                              onChange={(e) => handleUpdateCartNotes(item.productId, e.target.value)}
                              onBlur={() => { if (!item.notes) setExpandedNotes(prev => { const n = new Set(prev); n.delete(item.productId); return n; }); }}
                              className="min-h-[48px] text-xs resize-none"
                              rows={2}
                              autoFocus
                            />
                          ) : (
                            <button className="flex items-center gap-1 text-xs text-muted-foreground italic hover:text-foreground" onClick={() => setExpandedNotes(prev => new Set(prev).add(item.productId))}>
                              <Pencil className="w-3 h-3" />
                              {item.notes}
                            </button>
                          )
                        ) : (
                          <button className="flex items-center gap-1 text-xs text-primary hover:underline" onClick={() => setExpandedNotes(prev => new Set(prev).add(item.productId))}>
                            <MessageSquare className="w-3 h-3" />
                            + Observação
                          </button>
                        )}
                      </div>
                    ))
                  )}
                  <div ref={cartEndRef} />
                </div>
              </ScrollArea>

              {cart.length > 0 && (
                <div className="shrink-0 border-t p-4 space-y-3">
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>R$ {cartTotal.toFixed(2).replace('.', ',')}</span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 min-h-[52px] text-sm font-semibold"
                    onClick={() => setI9CartOpen(false)}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Adicionar mais
                  </Button>
                  <Button
                    className="flex-1 min-h-[60px] text-lg font-bold gap-2"
                    onClick={() => handleConfirmItems(true)}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span>Enviando...</span>
                      </>
                    ) : (
                      <>
                        <Printer className="w-6 h-6" />
                        Finalizar
                      </>
                    )}
                  </Button>
                </div>
                </div>
              )}
            </SheetContent>
          </Sheet>

        </>
      ) : (
        <Dialog open={addItemDialogOpen} onOpenChange={setAddItemDialogOpen}>
          <DialogContent className="max-w-4xl h-[90vh] max-h-[90vh] overflow-hidden flex flex-col p-0">
            <DialogHeader className="p-4 pb-0 shrink-0">
              <DialogTitle className="flex items-center gap-2">
                Adicionar Itens
                {selectedTab && (
                  <Badge variant="secondary">Comanda #{selectedTab.tab_number}</Badge>
                )}
              </DialogTitle>
            </DialogHeader>

            <div className="flex flex-col md:flex-row gap-4 flex-1 overflow-hidden p-4 min-h-0">
              {/* Products List */}
              <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                <div className="flex flex-col sm:flex-row gap-2 mb-4 shrink-0">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar produto..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-full sm:w-40">
                      <SelectValue placeholder="Categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      {categories.filter(c => c.active && c.waiterItem !== false).map((cat) => (
                        <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pr-2 pb-4">
                    {filteredProducts.map((product) => (
                      <Card 
                        key={product.id} 
                        className="cursor-pointer hover:shadow-md transition-shadow active:scale-95"
                        onClick={() => handleAddToCart(product)}
                      >
                        <CardContent className="p-2 sm:p-3">
                          <p className="font-medium text-xs sm:text-sm truncate">{product.name}</p>
                          <p className="text-xs sm:text-sm font-bold text-primary">
                            R$ {product.price.toFixed(2)}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cart */}
              <div className="w-full md:w-72 border-t md:border-t-0 md:border-l pt-4 md:pt-0 md:pl-4 flex flex-col min-h-0 max-h-[40vh] md:max-h-none">
                <div className="flex items-center gap-2 mb-2 md:mb-4">
                  <ShoppingCart className="w-4 h-4 md:w-5 md:h-5" />
                  <h3 className="font-semibold text-sm md:text-base flex-1">Carrinho ({cart.length})</h3>
                </div>

                <ScrollArea className="flex-1 min-h-0">
                  <div className="space-y-2 pr-4">
                    {cart.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-4">
                        Toque em um produto para adicionar
                      </p>
                    ) : (
                      cart.map((item) => (
                        <div key={item.productId} className="bg-muted rounded-lg space-y-2 p-2">
                          <div className="flex items-center justify-between">
                            <p className="text-xs sm:text-sm font-medium truncate flex-1">{item.productName}</p>
                            <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => handleRemoveFromCart(item.productId)}>
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => handleUpdateCartQuantity(item.productId, -1)}>
                                <Minus className="w-3 h-3" />
                              </Button>
                              <span className="w-6 text-center text-xs sm:text-sm">{item.quantity}</span>
                              <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => handleUpdateCartQuantity(item.productId, 1)}>
                                <Plus className="w-3 h-3" />
                              </Button>
                            </div>
                            <span className="text-xs sm:text-sm font-bold">
                              R$ {(item.quantity * item.unitPrice).toFixed(2)}
                            </span>
                          </div>
                          <Textarea
                            placeholder="Observação do item..."
                            value={item.notes}
                            onChange={(e) => handleUpdateCartNotes(item.productId, e.target.value)}
                            className="min-h-[48px] text-xs resize-none"
                            rows={2}
                          />
                        </div>
                      ))
                    )}
                    <div ref={cartEndRef} />
                  </div>
                </ScrollArea>

                {cart.length > 0 && (
                  <div className="border-t pt-3 mt-2 md:mt-4 space-y-2">
                    <div className="flex justify-between font-bold text-sm md:text-base">
                      <span>Total</span>
                      <span>R$ {cartTotal.toFixed(2)}</span>
                    </div>
                    <Button 
                      className="w-full gap-1"
                      onClick={() => handleConfirmItems(true)}
                      disabled={isProcessing}
                      size="sm"
                    >
                      {isProcessing ? (
                        <Loader2 className="animate-spin w-4 h-4" />
                      ) : (
                        <Printer className="w-4 h-4" />
                      )}
                      {!isProcessing && 'Finalizar e Imprimir'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Optionals Dialog */}
      {/* i9: Post-add confirmation sheet */}
      {isI9 && (
        <Sheet open={i9PostAddOpen} onOpenChange={setI9PostAddOpen}>
          <SheetContent side="bottom" className="rounded-t-2xl pb-8">
            <SheetHeader>
              <SheetTitle>Item adicionado!</SheetTitle>
            </SheetHeader>
            <button
              onClick={() => {
                setI9PostAddOpen(false);
                setI9CartOpen(true);
              }}
              className="text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors mt-2 text-left"
            >
              {cart.reduce((s, i) => s + i.quantity, 0)} {cart.reduce((s, i) => s + i.quantity, 0) === 1 ? 'item' : 'itens'} — R$ {cartTotal.toFixed(2).replace('.', ',')} · Ver itens ›
            </button>
            <div className="flex flex-col gap-3 mt-4">
              <Button
                variant="outline"
                size="lg"
                className="w-full"
                onClick={() => setI9PostAddOpen(false)}
              >
                + Adicionar mais itens
              </Button>
              <Button
                size="lg"
                className="w-full"
                onClick={() => {
                  setI9PostAddOpen(false);
                  handleConfirmItems(true);
                }}
                disabled={isProcessing}
              >
                {isProcessing ? <Loader2 className="animate-spin mr-2" /> : <Printer className="mr-2 h-4 w-4" />}
                Finalizar e Imprimir
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      )}

      {optionalsDialogProduct && (
        <PDVOptionalsDialog
          open={!!optionalsDialogProduct}
          onOpenChange={(open) => {
            if (!open) {
              setOptionalsDialogProduct(null);
              setOptionalsDialogGroups([]);
            }
          }}
          product={{
            id: optionalsDialogProduct.id,
            name: optionalsDialogProduct.name,
            price: optionalsDialogProduct.price,
            imageUrl: optionalsDialogProduct.imageUrl,
            category: optionalsDialogProduct.category,
          }}
          groups={optionalsDialogGroups}
          onAddToCart={handleOptionalsAddToCart}
          companyId={company?.id}
        />
      )}

      {/* Trocar de mesa Dialog */}
      <Dialog open={transferDialogOpen} onOpenChange={(o) => { if (!transferring) setTransferDialogOpen(o); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowLeftRight className="w-5 h-5" />
              Trocar de mesa
            </DialogTitle>
          </DialogHeader>
          {selectedTab && (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Mover <strong>Comanda #{selectedTab.tab_number}</strong> da{' '}
                <strong>Mesa {selectedTab.table?.number ?? '?'}</strong> para:
              </div>
              {(() => {
                const occupiedIds = new Set(openTabs.map(t => t.table_id).filter(Boolean) as string[]);
                const free = tables
                  .filter(t => t.id !== selectedTab.table_id && !occupiedIds.has(t.id))
                  .sort((a, b) => a.number - b.number);
                if (free.length === 0) {
                  return (
                    <div className="text-sm text-center py-6 text-muted-foreground">
                      Nenhuma mesa livre disponível
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto">
                    {free.map(t => (
                      <Button
                        key={t.id}
                        type="button"
                        variant={transferTargetTableId === t.id ? 'default' : 'outline'}
                        className="h-14 flex flex-col gap-0"
                        onClick={() => setTransferTargetTableId(t.id)}
                      >
                        <span className="text-xs">Mesa</span>
                        <span className="text-base font-bold">{t.number}</span>
                      </Button>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setTransferDialogOpen(false)}
              disabled={transferring}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleTransferTable}
              disabled={!transferTargetTableId || transferring}
            >
              {transferring ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Movendo...</>
              ) : (
                'Confirmar transferência'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
