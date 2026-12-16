import { groupItemsByStation } from '@/utils/printRouting';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useProducts } from '@/hooks/useProducts';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { useCategories } from '@/hooks/useCategories';
import { useSubcategories } from '@/hooks/useSubcategories';
import { useOptionalGroups } from '@/hooks/useOptionalGroups';
import { Product, ProductOptional, CartItem } from '@/types/product';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { ShoppingCart, Plus, Minus, Trash2, CheckCircle, Loader2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { parseComandaCode } from '@/utils/comandaCode';
import { LateralOptionalsWizard } from '@/components/menu/LateralOptionalsWizard';
import { MenuV2 } from '@/components/menu/MenuV2';
import { parseItemNotes } from '@/utils/orderNotesDisplay';
import { formatPrice, cn } from '@/lib/utils';
import { generateProductionTicketHTML } from '@/utils/printProductionTicket';
import { computeReadyOffsetMinutes } from '@/utils/estimatedReadyOffset';
import { useStoreAvailability, fetchStoreAvailability } from '@/hooks/useStoreAvailability';
import { effectiveStoreOpen } from '../../supabase/functions/_shared/store-availability';

interface MesaInfo {
  number: number;
  status: string;
  hasOpenTab: boolean;
  tabNumber: number | null;
}

export default function MesaQR() {
  const { slug } = useParams<{ slug: string }>();

  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [moduleEnabled, setModuleEnabled] = useState(false);
  const [mesas, setMesas] = useState<MesaInfo[]>([]);

  const [tableInput, setTableInput] = useState('');
  // Modo comanda individual (trava validada no servidor)
  const [comandaCards, setComandaCards] = useState(false);
  // "Usar mesas numeradas" (I9). Demais lojas: sempre true.
  const [numberedTables, setNumberedTables] = useState(true);
  const comandaOnly = comandaCards && !numberedTables;
  const [comandaInput, setComandaInput] = useState('');
  const [comandaNumber, setComandaNumber] = useState<number | null>(null);
  const [selectedMesa, setSelectedMesa] = useState<MesaInfo | null>(null);
  const [previewMesa, setPreviewMesa] = useState<MesaInfo | null>(null);
  const [tabPreview, setTabPreview] = useState<{
    loading: boolean;
    items: Array<{ id: string; productName: string; quantity: number; notes: string | null }>;
    tabNumber: number | null;
    transferLog: Array<{ from_table_number: number | null; to_table_number: number; at: string; by_name: string }>;
  }>({ loading: false, items: [], tabNumber: null, transferLog: [] });

  const { products } = useProducts({ companyId: companyId || undefined });
  const { settings } = useStoreSettings({ companyId: companyId || undefined });
  const availability = useStoreAvailability(companyId);
  const isOpen = !availability.loading && !availability.error && effectiveStoreOpen(true, availability.value, availability.now);
  const { categories: allCategories } = useCategories({ companyId: companyId || undefined });
  const { subcategories: allSubcategories } = useSubcategories({ companyId: companyId || undefined });
  // Hide subcategories disabled for the waiter/mesa module so their tiles
  // don't appear in the Mesa QR public catalog.
  const subcategories = useMemo(
    () => allSubcategories.filter(s => (s as any).waiterItem !== false && s.active !== false),
    [allSubcategories],
  );
  const { groups: optionalGroups } = useOptionalGroups({ companyId: companyId || undefined });

  const categories = useMemo(() => allCategories.filter(c => c.active), [allCategories]);
  const categoryIdByName = useMemo(() => {
    const m: Record<string, string> = {};
    categories.forEach(c => { m[c.name] = c.id; });
    return m;
  }, [categories]);

  const categoryEmojiMap = useMemo(() => {
    const m: Record<string, string> = {};
    categories.forEach(c => { if (c.emoji) m[c.name] = c.emoji; });
    return m;
  }, [categories]);
  const categoryImageMap = useMemo(() => {
    const m: Record<string, string> = {};
    categories.forEach(c => { if (c.imageUrl) m[c.name] = c.imageUrl; });
    return m;
  }, [categories]);

  const waiterProducts = useMemo(
    () => {
      const hiddenWaiterCategoryNames = new Set(
        categories.filter(c => (c as any).waiterItem === false).map(c => c.name)
      );
      return products.filter(
        p => p.active
          && p.waiterItem !== false
          && (p as any).qrItem !== false
          && !hiddenWaiterCategoryNames.has(p.category)
      );
    },
    [products, categories],
  );

  const orderedCategoryNames = useMemo(() => {
    const names = Array.from(new Set(waiterProducts.map(p => p.category)));
    return categories
      .filter(c => names.includes(c.name))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .map(c => c.name);
  }, [waiterProducts, categories]);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOptionals, setSelectedOptionals] = useState<ProductOptional[]>([]);
  const [selectedGroupItems, setSelectedGroupItems] = useState<Record<string, Map<string, number>>>({});
  const [itemNotes, setItemNotes] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{ tabNumber: number; tableNumber: number | null } | null>(null);
  const [addedDialog, setAddedDialog] = useState<{ name: string } | null>(null);

  // Detecta se há um garçom/admin logado pertencente à mesma loja.
  // Usado APENAS para exibir o botão "Trocar mesa". Não altera nenhum outro fluxo.
  const [isStaff, setIsStaff] = useState(false);
  useEffect(() => {
    let cancelled = false;
    async function checkStaff() {
      if (!companyId) { if (!cancelled) setIsStaff(false); return; }
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData?.session?.user?.id;
        if (!userId) { if (!cancelled) setIsStaff(false); return; }
        const [{ data: roles }, { data: belongs }] = await Promise.all([
          supabase.from('user_roles').select('role').eq('user_id', userId),
          supabase.from('company_users').select('company_id').eq('user_id', userId).eq('company_id', companyId).maybeSingle(),
        ]);
        const roleNames = (roles || []).map((r: any) => r.role);
        const hasStaffRole = roleNames.includes('waiter') || roleNames.includes('company_admin') || roleNames.includes('super_admin');
        if (cancelled) return;
        setIsStaff(hasStaffRole && !!belongs);
      } catch {
        if (!cancelled) setIsStaff(false);
      }
    }
    checkStaff();
    return () => { cancelled = true; };
  }, [companyId]);

  const refreshBoot = useCallback(async () => {
    if (!slug) return;
    setBootLoading(true);
    setBootError(null);
    try {
      const { data, error } = await supabase.functions.invoke('mesa-public', {
        body: { action: 'bootstrap', slug },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setCompanyId(data.companyId);
      setCompanyName(data.companyName);
      setModuleEnabled(!!data.moduleEnabled);
      setComandaCards(data.comandaCards === true);
      setNumberedTables(data.numberedTables !== false);
      setMesas(data.mesas || []);
    } catch (e: any) {
      setBootError(e?.message || 'erro');
    } finally {
      setBootLoading(false);
    }
  }, [slug]);

  useEffect(() => { refreshBoot(); }, [refreshBoot]);

  const selectedProductGroups = useMemo(() => {
    if (!selectedProduct) return [];
    const catId = categoryIdByName[selectedProduct.category];
    return optionalGroups
      .filter(g => {
        if (!g.active) return false;
        if (g.productIds.includes(selectedProduct.id)) return true;
        if (catId && g.categoryIds.includes(catId)) return true;
        return false;
      })
      .map(g => {
        const ov = g.productOverrides?.find(o => o.productId === selectedProduct.id);
        if (ov && (ov.minSelectOverride !== null || ov.maxSelectOverride !== null)) {
          return {
            ...g,
            minSelect: ov.minSelectOverride ?? g.minSelect,
            maxSelect: ov.maxSelectOverride ?? g.maxSelect,
          };
        }
        return g;
      })
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [selectedProduct, optionalGroups, categoryIdByName]);

  function toggleOptional(o: ProductOptional) {
    setSelectedOptionals(prev =>
      prev.some(x => x.id === o.id) ? prev.filter(x => x.id !== o.id) : [...prev, o],
    );
  }

  function toggleGroupItem(groupId: string, itemId: string, maxSelect: number) {
    setSelectedGroupItems(prev => {
      const cur = new Map(prev[groupId] || []);
      if (cur.has(itemId)) {
        cur.delete(itemId);
      } else {
        if (maxSelect > 0) {
          let total = 0;
          cur.forEach(q => { total += q; });
          if (total >= maxSelect) {
            const firstKey = cur.keys().next().value;
            if (firstKey) cur.delete(firstKey);
          }
        }
        cur.set(itemId, 1);
      }
      return { ...prev, [groupId]: cur };
    });
  }

  function changeGroupItemQty(groupId: string, itemId: string, delta: number, maxSelect: number, maxPerItem: number) {
    setSelectedGroupItems(prev => {
      const cur = new Map(prev[groupId] || []);
      const currentQty = cur.get(itemId) || 0;
      let newQty = currentQty + delta;
      if (newQty < 0) newQty = 0;
      if (maxPerItem > 0 && newQty > maxPerItem) newQty = maxPerItem;
      let total = 0;
      cur.forEach((q, k) => { if (k !== itemId) total += q; });
      if (maxSelect > 0 && total + newQty > maxSelect) newQty = maxSelect - total;
      if (newQty <= 0) cur.delete(itemId);
      else cur.set(itemId, newQty);
      return { ...prev, [groupId]: cur };
    });
  }

  function addToCart() {
    if (!selectedProduct) return;
    // valida mínimos
    for (const g of selectedProductGroups) {
      if (g.minSelect > 0) {
        const sel = selectedGroupItems[g.id];
        let count = 0;
        if (sel) sel.forEach(q => { count += q; });
        if (count < g.minSelect) {
          toast.error(`Selecione ao menos ${g.minSelect} em "${g.name}"`);
          return;
        }
      }
    }
    const groupedNames: string[] = [];
    let extraPrice = 0;
    for (const g of selectedProductGroups) {
      const sel = selectedGroupItems[g.id];
      if (!sel || sel.size === 0) continue;
      const parts: string[] = [];
      sel.forEach((qty, itemId) => {
        const item = g.items.find(i => i.id === itemId);
        if (!item) return;
        extraPrice += item.price * qty;
        parts.push(`${qty}x ${item.name}${item.price > 0 ? ` R$ ${formatPrice(item.price)}` : ''}`);
      });
      groupedNames.push(`${g.name}: ${parts.join(', ')}`);
    }
    const item: CartItem = {
      product: selectedProduct,
      quantity: 1,
      selectedOptionals: [...selectedOptionals],
      groupedOptionalNames: groupedNames.length > 0 ? groupedNames : undefined,
      notes: itemNotes || undefined,
    };
    setCart(prev => [...prev, item]);
    toast.success(`${selectedProduct.name} adicionado!`, { duration: 1500 });
    const addedName = selectedProduct.name;
    setSelectedProduct(null);
    setSelectedOptionals([]);
    setSelectedGroupItems({});
    setItemNotes('');
    setAddedDialog({ name: addedName });
  }

  function cartItemTotal(it: CartItem): number {
    const opts = it.selectedOptionals.reduce((s, o) => s + o.price, 0);
    let groupExtras = 0;
    if (it.groupedOptionalNames) {
      // groupedOptionalNames already represented in display name; price already computed when added
      // but we need to recompute extras from selection => approximate via parsing
      it.groupedOptionalNames.forEach(line => {
        const matches = line.matchAll(/R\$\s*([\d.,]+)/g);
        for (const m of matches) {
          const v = parseFloat(m[1].replace(/\./g, '').replace(',', '.'));
          if (Number.isFinite(v)) groupExtras += v;
        }
      });
    }
    return (it.product.price + opts + groupExtras) * it.quantity;
  }

  const cartTotal = cart.reduce((s, it) => s + cartItemTotal(it), 0);
  const cartCount = cart.reduce((s, it) => s + it.quantity, 0);

  function buildItemDisplayName(it: CartItem): string {
    let name = it.product.name;
    if (it.selectedOptionals.length > 0) {
      name += ` (${it.selectedOptionals.map(o => o.name).join(', ')})`;
    }
    if (it.groupedOptionalNames && it.groupedOptionalNames.length > 0) {
      name += ` [${it.groupedOptionalNames.join(' | ')}]`;
    }
    return name;
  }

  async function confirmOrder() {
    if (!companyId || !selectedMesa || cart.length === 0) return;
    setSubmitting(true);
    try {
      if (!effectiveStoreOpen(true, await fetchStoreAvailability(companyId))) {
        toast.error('Estabelecimento fechado no momento');
        return;
      }
      const items = cart.map(it => {
        const unit = cartItemTotal(it) / it.quantity;
        return {
          productId: it.product.id,
          productName: buildItemDisplayName(it),
          quantity: it.quantity,
          unitPrice: unit,
          notes: it.notes || null,
        };
      });

      // Comanda de produção (mesma lógica do garçom/cardápio público):
      // só monta o HTML quando o toggle "Impressão Automática > Comanda
      // de Produção" estiver ligado. Se faltar algo, o submit segue normal
      // — a edge function só insere em print_queue se houver HTML.
      let productionTicketHtml: string | null = null;
      let ticketLabel: string | null = null;
      let productionTickets: { html: string; stationId: string | null }[] | null = null;
      let productionPreparationFailed = false;
      if (settings.autoPrintProductionTicket && selectedMesa) {
        try {
          // MesaQR é exclusivo da Lancheria I9 (V3) — sempre envia grupos.
          const I9_COMPANY_ID = '8c9e7a0e-dbb6-49b9-8344-c23155a71164';
          const sendGroupedV3 = companyId === I9_COMPANY_ID;
          const productionItems = cart.map((item) => {
            const additionalNames: string[] = [];
            const groupedOptionals: { groupName: string; items: string }[] = [];
            if (item.groupedOptionalNames && item.groupedOptionalNames.length > 0) {
              for (const entry of item.groupedOptionalNames) {
                const hasColon = entry.includes(':');
                const groupName = hasColon ? entry.split(':')[0].trim() : 'Adicionais';
                const afterColon = hasColon ? entry.split(':').slice(1).join(':') : entry;
                const parts = afterColon
                  .split(',')
                  .map((s) => s.replace(/\s*R\$\s*[\d.,]+\s*$/i, '').trim())
                  .filter(Boolean);
                additionalNames.push(...parts);
                const itemsWithPrice = afterColon
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .join(', ');
                if (parts.length > 0) groupedOptionals.push({ groupName, items: itemsWithPrice });
              }
            } else if (item.selectedOptionals.length > 0) {
              additionalNames.push(...item.selectedOptionals.map((o) => o.name));
              if (sendGroupedV3) {
                groupedOptionals.push({
                  groupName: 'Adicionais',
                  items: item.selectedOptionals
                    .map((o) =>
                      o.price > 0
                        ? `${o.name} R$${o.price.toFixed(2).replace('.', ',')}`
                        : o.name
                    )
                    .join(', '),
                });
              }
            }

            const notesParts: string[] = [];
            if (additionalNames.length > 0) {
              notesParts.push(`Adicionais: ${additionalNames.join(', ')}`);
            }
            if (item.notes) notesParts.push(item.notes);

            let description: string | undefined;
            if (item.product.description) {
              const cat = categories.find((c) => c.name === item.product.category);
              if (cat?.printDescription) description = item.product.description;
            }

            return {
              productName: item.product.name,
              quantity: item.quantity,
              notes: notesParts.length > 0 ? notesParts.join(' | ') : undefined,
              description,
              groupedOptionals:
                sendGroupedV3 && groupedOptionals.length > 0 ? groupedOptionals : undefined,
            };
          });

          const buildTicket = (ticketItems: typeof productionItems) => generateProductionTicketHTML({
            tabNumber: 0,
            tableNumber: comandaOnly ? 0 : selectedMesa.number,
            items: ticketItems,
            createdAt: new Date(),
            paperSize: settings.printerPaperSize,
            referenceLabel: comandaOnly ? `COMANDA ${comandaNumber} (QR)` : `MESA ${selectedMesa.number} (QR)`,
            layout: settings.printLayout,
            orderType: 'table',
            showReadyTime: true,
            readyOffsetMinutes: computeReadyOffsetMinutes(settings.estimatedWaitTime, 30),
          });
          productionTicketHtml = buildTicket(productionItems);
          ticketLabel = comandaOnly ? `Comanda ${comandaNumber} (QR)` : `Mesa ${selectedMesa.number} (QR)`;
          // 2 impressoras: um papel por estação. Com 1 impressora segue o papel único acima.
          const itemSource = new Map(productionItems.map((p, i) => [p as object, cart[i]]));
          const stationGroups = await groupItemsByStation(
            companyId,
            productionItems,
            (p) => itemSource.get(p)?.product.category,
            (p) => (itemSource.get(p)?.product as any)?.subcategoryId,
            true,
          );
          if (stationGroups.some((g) => g.station_id)) {
            productionTickets = stationGroups.map((g) => ({ html: buildTicket(g.items), stationId: g.station_id }));
          }
        } catch (e) {
          console.error('MesaQR production ticket build error:', e);
          productionPreparationFailed = true;
          productionTicketHtml = null;
          ticketLabel = null;
          productionTickets = null;
        }
      }

      const { data, error } = await supabase.functions.invoke('mesa-public', {
        body: {
          action: 'submit-order',
          companyId,
          ...(comandaOnly ? {} : { tableNumber: selectedMesa.number }),
          ...(comandaCards ? { comandaNumber } : {}),
          items,
          productionTicketHtml,
          ticketLabel,
          ...(productionTickets ? { productionTickets } : {}),
        },
      });
      if (error) throw error;
      if (data?.error === 'comanda_in_other_table') {
        toast.error('Essa comanda está aberta em outra mesa. Chame o garçom.');
        return;
      }
      if (data?.error) throw new Error(data.error);
      if (productionPreparationFailed) {
        toast.error('Pedido criado, mas a comanda não foi enviada para impressão. Avise o garçom.');
      }
      setSuccessInfo({ tabNumber: comandaCards && comandaNumber ? comandaNumber : data.tabNumber, tableNumber: data.tableNumber });
      setCart([]);
      setCartOpen(false);
      await refreshBoot();
    } catch (e: any) {
      toast.error('Erro ao enviar pedido: ' + (e?.message || ''));
    } finally {
      setSubmitting(false);
    }
  }

  // ================ RENDER ================

  if (bootLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (bootError || !companyId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card><CardContent className="py-8 text-center">
          <p className="text-muted-foreground">Loja não encontrada</p>
        </CardContent></Card>
      </div>
    );
  }

  if (!moduleEnabled) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md"><CardContent className="py-8 text-center space-y-2">
          <h2 className="text-lg font-bold">Cardápio de Mesa indisponível</h2>
          <p className="text-sm text-muted-foreground">Esta loja não tem o cardápio de mesa habilitado no momento.</p>
        </CardContent></Card>
      </div>
    );
  }

  if (successInfo) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <Card className="max-w-md w-full"><CardContent className="py-10 text-center space-y-4">
          <div className="flex justify-center"><CheckCircle className="w-16 h-16 text-green-500" /></div>
          <h2 className="text-xl font-bold">Pedido enviado!</h2>
          <p className="text-sm text-muted-foreground">
            {successInfo.tableNumber ? <>Mesa <strong>{successInfo.tableNumber}</strong> · </> : null}Comanda <strong>#{successInfo.tabNumber}</strong>
          </p>
          <p className="text-xs text-muted-foreground">Em breve seu pedido será preparado. Bom apetite!</p>
          <div className="flex flex-col gap-2 pt-4">
            <Button onClick={() => setSuccessInfo(null)}>Adicionar mais itens</Button>
            {isStaff && (
              <Button variant="outline" onClick={() => { setSuccessInfo(null); setSelectedMesa(null); setTableInput(''); }}>
                Trocar de mesa
              </Button>
            )}
          </div>
        </CardContent></Card>
      </div>
    );
  }

  // Step 1: prompt mesa
  if (!selectedMesa) {
    async function loadTabPreview(mesa: MesaInfo) {
      setTabPreview({ loading: true, items: [], tabNumber: mesa.tabNumber, transferLog: [] });
      try {
        const { data, error } = await supabase.functions.invoke('mesa-public', {
          body: { action: 'get-tab-items', companyId, tableNumber: mesa.number },
        });
        if (error || !data?.ok) {
          setTabPreview({ loading: false, items: [], tabNumber: mesa.tabNumber, transferLog: [] });
          return;
        }
        setTabPreview({
          loading: false,
          items: data.items || [],
          tabNumber: data.tabNumber ?? mesa.tabNumber,
          transferLog: data.transferLog || [],
        });
      } catch {
        setTabPreview({ loading: false, items: [], tabNumber: mesa.tabNumber, transferLog: [] });
      }
    }

    function trySelect() {
      if (comandaOnly) {
        const c = parseComandaCode(comandaInput);
        if (!c) {
          toast.error('Informe o número da sua comanda (cartão)');
          return;
        }
        setComandaNumber(c);
        setSelectedMesa({ number: 0, status: 'available', hasOpenTab: false, tabNumber: null });
        return;
      }
      const n = parseInt(tableInput, 10);
      if (!Number.isFinite(n) || n <= 0) {
        toast.error('Informe um número de mesa válido');
        return;
      }
      const mesa = mesas.find(m => m.number === n);
      if (!mesa) {
        toast.error(`Mesa ${n} não encontrada`);
        return;
      }
      if (comandaCards) {
        const c = parseComandaCode(comandaInput);
        if (!c) {
          toast.error('Informe o número da sua comanda (cartão)');
          return;
        }
        setComandaNumber(c);
        setSelectedMesa(mesa);
        return;
      }
      if (mesa.hasOpenTab) {
        setPreviewMesa(mesa);
        loadTabPreview(mesa);
      } else {
        setSelectedMesa(mesa);
      }
    }

    if (previewMesa) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-background">
          <Card className="max-w-md w-full"><CardContent className="py-8 space-y-4">
            <div className="text-center space-y-1">
              <h1 className="text-xl font-bold">{companyName}</h1>
              <p className="text-sm text-muted-foreground">
                Mesa {previewMesa.number}
                {tabPreview.tabNumber ? ` · Comanda #${tabPreview.tabNumber}` : ''}
              </p>
            </div>
            <div className="space-y-2">
              {tabPreview.transferLog.length > 0 && (
                <div className="space-y-1">
                  <Label className="font-bold">Histórico de trocas de mesa</Label>
                  <div className="border rounded-md divide-y bg-muted/30 max-h-32 overflow-y-auto">
                    {tabPreview.transferLog.map((entry, idx) => {
                      const when = (() => {
                        try {
                          return new Date(entry.at).toLocaleString('pt-BR', {
                            timeZone: 'America/Sao_Paulo',
                            day: '2-digit', month: '2-digit',
                            hour: '2-digit', minute: '2-digit',
                          });
                        } catch { return ''; }
                      })();
                      return (
                        <div key={idx} className="px-3 py-1.5 text-xs text-muted-foreground">
                          {entry.from_table_number != null
                            ? <>Mesa <span className="font-bold">{entry.from_table_number}</span> → <span className="font-bold">{entry.to_table_number}</span></>
                            : <>Atribuída à mesa <span className="font-bold">{entry.to_table_number}</span></>}
                          {entry.by_name ? ` · ${entry.by_name}` : ''}
                          {when ? ` · ${when}` : ''}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <Label className="font-bold">Itens nessa comanda</Label>
              {tabPreview.loading ? (
                <div className="flex items-center justify-center py-6 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin mr-2" /> Carregando...
                </div>
              ) : tabPreview.items.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhum item enviado ainda.
                </p>
              ) : (
                <div className="border rounded-md divide-y max-h-[40vh] overflow-y-auto">
                  {tabPreview.items.map(it => {
                    // Parse grouped optionals from "Name [GroupA: items | GroupB: items]"
                    let displayName = it.productName;
                    const groupedOptionals: { groupName: string; items: string }[] = [];
                    const m = it.productName.match(/^(.*?)\s*\[(.+)\]\s*$/);
                    if (m) {
                      displayName = m[1].trim();
                      const inner = m[2].trim();
                      if (inner.includes(':')) {
                        inner.split('|').map(g => g.trim()).filter(Boolean).forEach(groupStr => {
                          const colonIdx = groupStr.indexOf(':');
                          if (colonIdx > -1) {
                            groupedOptionals.push({
                              groupName: groupStr.substring(0, colonIdx).trim(),
                              items: groupStr.substring(colonIdx + 1).trim(),
                            });
                          } else {
                            groupedOptionals.push({ groupName: 'Adicionais', items: groupStr });
                          }
                        });
                      } else {
                        groupedOptionals.push({ groupName: 'Adicionais', items: inner });
                      }
                    }
                    const { description, observation } = parseItemNotes(it.notes);
                    return (
                      <div key={it.id} className="px-3 py-2 text-sm">
                        <div className="font-medium">
                          {it.quantity}x {displayName}
                        </div>
                        {groupedOptionals.length > 0 && (
                          <div className="ml-4 mt-0.5 space-y-0.5">
                            {groupedOptionals.map((group, i) => (
                              <p key={i} className="text-xs text-muted-foreground">
                                <span className="font-bold">{group.groupName}:</span> {group.items}
                              </p>
                            ))}
                          </div>
                        )}
                        {description && (
                          <p className="text-xs text-muted-foreground ml-4">
                            ↳ <span className="font-bold">Descrição:</span> {description}
                          </p>
                        )}
                        {observation && (
                          <p className="text-xs text-muted-foreground italic ml-4">
                            ↳ <span className="font-bold not-italic">Observação:</span> {observation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <Button
              className="w-full h-12"
              onClick={() => { setSelectedMesa(previewMesa); setPreviewMesa(null); }}
              disabled={tabPreview.loading}
            >
              Acessar cardápio
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => { setPreviewMesa(null); setTabPreview({ loading: false, items: [], tabNumber: null, transferLog: [] }); }}
            >
              Voltar
            </Button>
          </CardContent></Card>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <Card className="max-w-md w-full"><CardContent className="py-8 space-y-4">
          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold">{companyName}</h1>
            <p className="text-sm text-muted-foreground">Cardápio de Mesa</p>
          </div>
          {!comandaOnly && (<div className="space-y-2">
            <Label htmlFor="mesa-num">Número da sua mesa</Label>
            <Input
              id="mesa-num"
              type="number"
              inputMode="numeric"
              min={1}
              value={tableInput}
              onChange={e => setTableInput(e.target.value)}
              placeholder="Ex: 5"
              className="text-center text-2xl h-14"
              onKeyDown={e => { if (e.key === 'Enter') trySelect(); }}
            />
          </div>)}
          {comandaCards && (
            <div className="space-y-2">
              <Label htmlFor="comanda-num">Número da sua comanda (cartão)</Label>
              <Input
                id="comanda-num"
                inputMode="numeric"
                value={comandaInput}
                onChange={e => setComandaInput(e.target.value)}
                placeholder="Ex: 026"
                className="text-center text-2xl h-14"
                onKeyDown={e => { if (e.key === 'Enter') trySelect(); }}
              />
            </div>
          )}
          <Button className="w-full h-12" onClick={trySelect}>Acessar cardápio</Button>
          <p className="text-xs text-center text-muted-foreground">
            {comandaOnly ? 'Confira o número no seu cartão de comanda' : 'Confira o número da mesa no cartão sobre ela'}
          </p>
        </CardContent></Card>
      </div>
    );
  }

  // Step 2: cardápio
  return (
    <div className="min-h-screen bg-background">
      {/* Faixa identificando a mesa */}
      <div className="bg-primary text-primary-foreground px-4 py-2 text-xs flex items-center justify-between gap-2">
        <span className="font-semibold truncate">
          {comandaOnly ? `Comanda ${comandaNumber ?? ''}` : `Mesa ${selectedMesa.number}`}
          {!comandaOnly && comandaCards && comandaNumber ? ` · Comanda ${comandaNumber}` : ''}
          {!comandaCards && selectedMesa.hasOpenTab && ` · Comanda #${selectedMesa.tabNumber}`}
        </span>
        {isStaff && (
          <button
            onClick={() => setSelectedMesa(null)}
            className="underline underline-offset-2 hover:opacity-80"
          >
            Trocar mesa
          </button>
        )}
      </div>

      <MenuV2
        company={{ id: companyId, name: companyName, slug: slug || '', phone: null, address: null }}
        settings={{ ...settings, storeName: companyName }}
        activeProducts={waiterProducts}
        newProducts={[]}
        allOrderedCategories={orderedCategoryNames}
        categoryEmojiMap={categoryEmojiMap}
        categoryImageMap={categoryImageMap}
        categoryIdMap={categoryIdByName}
        subcategories={subcategories}
        floatingPhoto={(settings as any)?.floatingPhoto}
        cartItemsCount={cartCount}
        cartTotal={cartTotal}
        isOpen={isOpen}
        formattedHours={availability.override?.mode === 'closed' ? 'Fechada temporariamente hoje' : ''}
        schedulingEnabled={false}
        onProductSelect={(p) => setSelectedProduct(p)}
        onCartOpen={() => setCartOpen(true)}
        onNavigateBack={() => setSelectedMesa(null)}
        hideEstimatedWaitTime
      />

      {/* Product dialog */}
      <Dialog open={!!selectedProduct} onOpenChange={open => {
        if (!open) { setSelectedProduct(null); setSelectedOptionals([]); setSelectedGroupItems({}); setItemNotes(''); }
      }}>
        <DialogContent className="h-[85dvh] flex flex-col p-0 gap-0 overflow-hidden" onOpenAutoFocus={e => e.preventDefault()}>
          <DialogHeader className="px-6 pt-6 pb-3 border-b">
            <DialogTitle>{selectedProduct?.name}</DialogTitle>
          </DialogHeader>
          <div className={(selectedProduct && (selectedProductGroups.length > 0 || (selectedProduct.optionals && selectedProduct.optionals.filter(o => o.active).length > 0))) ? "flex-1 min-h-0 flex flex-col overflow-hidden" : "flex-1 overflow-y-auto"}>
            {selectedProduct && (
              <>
                {selectedProduct.imageUrl && (
                  <img src={selectedProduct.imageUrl} alt={selectedProduct.name} className="w-full h-48 object-cover flex-shrink-0" />
                )}
                <div className={((selectedProductGroups.length > 0 || (selectedProduct.optionals && selectedProduct.optionals.filter(o => o.active).length > 0))) ? "px-6 py-4 flex-1 min-h-0 flex flex-col" : "px-6 py-4"}>
                  {(selectedProductGroups.length > 0 || (selectedProduct.optionals && selectedProduct.optionals.filter(o => o.active).length > 0)) ? (
                    <LateralOptionalsWizard
                      product={selectedProduct}
                      groups={selectedProductGroups as any}
                      oldStyleOptionals={selectedProduct.optionals?.filter(o => o.active) || []}
                      selectedOptionals={selectedOptionals}
                      selectedGroupItems={selectedGroupItems}
                      itemNotes={itemNotes}
                      onToggleOptional={toggleOptional}
                      onToggleGroupItem={toggleGroupItem}
                      onChangeGroupItemQty={changeGroupItemQty}
                      onNotesChange={setItemNotes}
                      onAddToCart={addToCart}
                      isI9
                    />
                  ) : (
                    <div className="space-y-4">
                      {selectedProduct.description && (
                        <p className="text-sm text-muted-foreground">{selectedProduct.description}</p>
                      )}
                      <p className="text-2xl font-bold text-green-600">R$ {formatPrice(selectedProduct.price)}</p>
                      <div>
                        <Label>Observações</Label>
                        <Input value={itemNotes} onChange={e => setItemNotes(e.target.value)} placeholder="Ex: sem cebola" />
                      </div>
                      <Button className="w-full" size="lg" onClick={addToCart}>
                        Adicionar ao carrinho — R$ {formatPrice(selectedProduct.price)}
                      </Button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Cart sheet */}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] flex flex-col p-0">
          <SheetHeader className="px-4 py-3 border-b">
            <SheetTitle>Seu pedido — {comandaOnly ? `Comanda ${comandaNumber ?? ''}` : `Mesa ${selectedMesa.number}`}</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cart.length === 0 && (
              <p className="text-center text-muted-foreground py-8">Carrinho vazio</p>
            )}
            {cart.map((it, idx) => (
              <Card key={idx}>
                <CardContent className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{it.product.name}</p>
                      {it.selectedOptionals.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          {it.selectedOptionals.map(o => o.name).join(', ')}
                        </p>
                      )}
                      {it.groupedOptionalNames?.map((g, i) => (
                        <p key={i} className="text-xs text-muted-foreground">{g}</p>
                      ))}
                      {it.notes && <p className="text-xs italic">"{it.notes}"</p>}
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => setCart(cart.filter((_, i) => i !== idx))}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" className="h-7 w-7 p-0"
                        onClick={() => setCart(cart.map((c, i) => i === idx ? { ...c, quantity: Math.max(1, c.quantity - 1) } : c))}>
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="text-sm font-semibold w-6 text-center">{it.quantity}</span>
                      <Button size="sm" variant="outline" className="h-7 w-7 p-0"
                        onClick={() => setCart(cart.map((c, i) => i === idx ? { ...c, quantity: c.quantity + 1 } : c))}>
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                    <span className="text-green-600 font-bold text-sm">R$ {formatPrice(cartItemTotal(it))}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="border-t p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Total</span>
              <span className="text-xl font-bold text-green-600">R$ {formatPrice(cartTotal)}</span>
            </div>
            <Button
              className="w-full h-12"
              onClick={confirmOrder}
              disabled={!isOpen || submitting || cart.length === 0}
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : !isOpen ? 'Estabelecimento fechado' : 'Confirmar pedido'}
            </Button>
            <p className="text-xs text-center text-muted-foreground">
              O pagamento será feito ao garçom no fechamento da mesa
            </p>
          </div>
        </SheetContent>
      </Sheet>

      {/* Item adicionado — escolher próximo passo */}
      <Dialog open={!!addedDialog} onOpenChange={open => { if (!open) setAddedDialog(null); }}>
        <DialogContent className="max-w-sm p-0 gap-0 overflow-hidden">
          <div className="bg-primary/10 px-6 pt-6 pb-4 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/20 mb-2">
              <CheckCircle className="h-7 w-7 text-primary" />
            </div>
            <h3 className="text-lg font-bold">Item adicionado!</h3>
            {addedDialog?.name && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{addedDialog.name}</p>
            )}
          </div>
          <div className="px-6 py-4 flex flex-col gap-2">
            <Button
              variant="outline"
              className="w-full h-12 border-primary text-primary hover:bg-primary/10"
              onClick={() => setAddedDialog(null)}
            >
              <Plus className="w-4 h-4 mr-2" /> Adicionar mais itens
            </Button>
            <Button
              className="w-full h-12"
              onClick={() => { setAddedDialog(null); setCartOpen(true); }}
            >
              <ShoppingCart className="w-4 h-4 mr-2" /> Finalizar pedido
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
