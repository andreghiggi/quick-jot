import { groupItemsByStation } from '@/utils/printRouting';
import { resolveStoreNeighborhoodNames } from '@/lib/cityNeighborhoodPresets';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { z } from 'zod';
import { generateProductionTicketHTML } from '@/utils/printProductionTicket';
import { printOnlyReceipt, isGdiReceiptCompany } from '@/utils/pdvV2Print';
import { computeReadyOffsetMinutes } from '@/utils/estimatedReadyOffset';
import { Progress } from '@/components/ui/progress';
import { NovidadesSlideshow } from '@/components/menu/NovidadesSlideshow';
import { useParams, useNavigate } from 'react-router-dom';
import { useProducts } from '@/hooks/useProducts';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import { useCategories } from '@/hooks/useCategories';
import { useSubcategories } from '@/hooks/useSubcategories';
import { useOptionalGroups, OptionalGroup } from '@/hooks/useOptionalGroups';
import { useCombos } from '@/hooks/useCombos';
import { useDeliveryNeighborhoods } from '@/hooks/useDeliveryNeighborhoods';
import { useBusinessHours } from '@/hooks/useBusinessHours';
import { usePaymentMethods } from '@/hooks/usePaymentMethods';
import { Product, ProductOptional, CartItem } from '@/types/product';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ShoppingCart, Plus, Minus, Trash2, Send, CheckCircle, Search, Clock, AlertCircle, MessageSquare, Copy, Link as LinkIcon } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { cn, formatPrice } from '@/lib/utils';
import { MenuV2 } from '@/components/menu/MenuV2';
import { AddedToCartDialog } from '@/components/menu/AddedToCartDialog';
import { LateralOptionalsWizard } from '@/components/menu/LateralOptionalsWizard';
import { detectDomainContext, COMANDATECH_ROOT, LEGACY_HOST } from '@/utils/domainRouting';
import { useCustomerAddresses, CustomerAddress } from '@/hooks/useCustomerAddresses';
import { CustomerAddressPicker } from '@/components/menu/CustomerAddressPicker';
import { AddressCepInput } from '@/components/menu/AddressCepInput';
import { AddressLabelInput } from '@/components/menu/AddressLabelInput';
import { AddressNeighborhoodInput } from '@/components/menu/AddressNeighborhoodInput';
import { normalizeNeighborhood } from '@/lib/addressFormRules';
import { customerPhoneKey, validCustomerPhone, validCheckoutPhone, saveCustomerAddress } from '@/lib/customerAddress';
import { usePublicCoupons } from '@/hooks/usePublicCoupons';
import { FloristGiftSection } from '@/components/menu/FloristGiftSection';
import { FloristItemDestination } from '@/components/menu/FloristItemDestination';
import { validateDestination, destinationKey, totalDeliveryFee, describeDestination, type FloristDestination } from '@/lib/floristDestination';
import { validateGift, normalizePhone, GiftInput } from '@/lib/floristGift';
import { DeliveryShift, fetchDeliveryShifts, getSlotsForDate } from '@/lib/floristShifts';
import { acceptsDeliveryToday, fetchSameDayConfig, pickupNotice, selectableSlots } from '@/lib/floristSameDay';
import { useFloristSameDay } from '@/hooks/useFloristSameDay';
import { useFloristStock } from '@/hooks/useFloristStock';
import { findStockShortages, stockShortageMessage } from '@/lib/floristStock';
const todaySP = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
import { computeCouponDiscount, type Coupon } from '@/hooks/useCoupons';
import { Ticket, X as XIcon } from 'lucide-react';
import { refreshCartPrices } from '@/utils/cartPriceRefresh';
import { getCompanyTerminology, getPublicMenuColor } from '@/lib/companyProfile';
import { fetchStoreAvailability } from '@/hooks/useStoreAvailability';
import { effectiveStoreOpen, effectiveSchedulingToday } from '../../supabase/functions/_shared/store-availability';

interface Company {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  address: string | null;
  subdomain?: string | null;
}

export default function Menu() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  
  const [company, setCompany] = useState<Company | null>(null);
  const [companyLoading, setCompanyLoading] = useState(true);
  const [companyNotFound, setCompanyNotFound] = useState(false);
  const [isFlorist, setIsFlorist] = useState(false);

  // Detecta se viemos por subdomínio (ex: lancheriadai9.comandatech.com.br) ou pela rota /cardapio/:slug
  const domainCtx = detectDomainContext();
  const subdomainFromHost = domainCtx.kind === 'store' ? domainCtx.subdomain : null;

  // Fetch company by slug OU por subdomain
  useEffect(() => {
    async function fetchCompany() {
      const lookupBy = subdomainFromHost ? 'subdomain' : 'slug';
      const lookupValue = subdomainFromHost ?? slug;

      if (!lookupValue) {
        // Sem identificação de loja → volta pra raiz
        navigate('/');
        return;
      }

      try {
        const { data, error } = await supabase
          .from('companies')
          .select('id, name, slug, phone, address, subdomain, address_cep')
          .eq(lookupBy, lookupValue)
          .eq('active', true)
          .single();

        if (error || !data) {
          setCompanyNotFound(true);
        } else {
          // 🔁 Redirect automático APENAS a partir do domínio legado (agilizeerp).
          // Em app.comandatech.com.br/cardapio/:slug o cardápio renderiza na própria rota.
          const host = window.location.hostname.toLowerCase();
          const onLegacy = host === LEGACY_HOST || host.endsWith('.agilizeerp.com.br');
          const onSubdomain = subdomainFromHost !== null;

          if (data.subdomain && !onSubdomain && onLegacy) {
            const target = `https://${data.subdomain}.${COMANDATECH_ROOT}/`;
            window.location.replace(target);
            return;
          }

          setCompany(data);
          const { data: floristEnabled } = await supabase.rpc('is_company_module_enabled', {
            _company_id: data.id,
            _module_name: 'floricultura',
          });
          setIsFlorist(floristEnabled === true);
        }
      } catch (error) {
        console.error('Error fetching company:', error);
        setCompanyNotFound(true);
      } finally {
        setCompanyLoading(false);
      }
    }

    fetchCompany();
  }, [slug, subdomainFromHost, navigate]);

  const { products, loading: productsLoading, getMenuProducts, getNewProducts, refetchSilent: refetchProductsSilent } = useProducts({ companyId: company?.id });
  const { settings, loading: settingsLoading } = useStoreSettings({ companyId: company?.id });
  const { categories: allCategories, loading: categoriesLoading } = useCategories({ companyId: company?.id });
  const { subcategories: allSubcategories } = useSubcategories({ companyId: company?.id });
  // Filter out categories/subcategories hidden from the public menu
  const categories = useMemo(() => allCategories.filter(c => c.menuItem !== false), [allCategories]);
  const subcategories = useMemo(() => allSubcategories.filter(s => s.menuItem !== false), [allSubcategories]);
  const { neighborhoods, loading: neighborhoodsLoading, getActiveNeighborhoods } = useDeliveryNeighborhoods({ companyId: company?.id });
  const { loading: hoursLoading, availabilityError, isCurrentlyOpen, willOpenLaterToday, getFormattedHours, config: hoursConfig } = useBusinessHours({ companyId: company?.id });
  const { groups: optionalGroups, loading: groupsLoading } = useOptionalGroups({ companyId: company?.id });
  const { combos } = useCombos({ companyId: company?.id });
  const { activePaymentMethods, loading: paymentMethodsLoading } = usePaymentMethods({ companyId: company?.id, channel: 'menu' });
  // Divisão Entrega/Retirada nas formas de pagamento — liberado para todas as lojas.
  const isI9PaymentSplit = true;
  const isOpen = isCurrentlyOpen();
  // Scheduling só é oferecido se:
  //  - a toggle de aceitar agendamento estiver ligada, E
  //  - existe um período de funcionamento ainda por abrir HOJE.
  // Se hoje está 100% fechado (ou já passou do último horário), agendamento é bloqueado.
  // Lojas com alwaysOpen continuam intocadas (isOpen=true cobre o caso).
  const schedulingEnabled = settings.acceptOrderScheduling && willOpenLaterToday();
  const canOrder = !hoursLoading && !availabilityError && (isOpen || schedulingEnabled);
  const formattedHours = getFormattedHours();


  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOptionals, setSelectedOptionals] = useState<ProductOptional[]>([]);
  const [itemNotes, setItemNotes] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [autoCouponApplied, setAutoCouponApplied] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCpf, setCustomerCpf] = useState('');
  const [customerBirthDate, setCustomerBirthDate] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNumber, setDeliveryNumber] = useState('');
  const [deliveryComplement, setDeliveryComplement] = useState('');
  const [deliveryNeighborhood, setDeliveryNeighborhood] = useState('');
  const [deliveryReference, setDeliveryReference] = useState('');
  const [deliveryCity, setDeliveryCity] = useState('');
  const [deliveryState, setDeliveryState] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [changeFor, setChangeFor] = useState('');
  const [deliveryType, setDeliveryType] = useState<'pickup' | 'city' | 'interior' | 'neighborhood' | ''>('');
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<string>('');
  const [gift, setGift] = useState<GiftInput & { allowNotify?: boolean }>({ isGift: true, cardIncluded: true });
  const [orderSent] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const customerLookupGeneration = useRef(0);
  const customerPhoneRef = useRef('');
  const [addressLabel, setAddressLabel] = useState('');
  const [newAddressMode, setNewAddressMode] = useState(false);
  const [itemDestination, setItemDestination] = useState<Partial<FloristDestination>>({});
  const [deliveryShifts, setDeliveryShifts] = useState<DeliveryShift[]>([]);
  const { config: sameDay, now: sameDayNow } = useFloristSameDay(company?.id, isFlorist);
  const floristStock = useFloristStock(company?.id, isFlorist);
  /** Floricultura com venda sem saldo desligada: avisa e devolve true quando faltar estoque. */
  function stockBlocked(lines: { product: Product; quantity: number }[]) {
    if (!isFlorist) return false;
    const fresh = lines.map((l) => ({ ...l, product: products.find((p) => p.id === l.product.id) ?? l.product }));
    const shortage = findStockShortages(fresh, floristStock)[0];
    if (shortage) toast.error(stockShortageMessage(shortage));
    return !!shortage;
  }
  const [showNewCustomerPopup, setShowNewCustomerPopup] = useState(false);
  const [newCustomerPromptedFor, setNewCustomerPromptedFor] = useState<string | null>(null);
  const customerNameRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Set<string>>(new Set());
  const [showAddedToCart, setShowAddedToCart] = useState(false);
  const [lastAddedItem, setLastAddedItem] = useState<CartItem | null>(null);
  // Fluxo de combo: usuário escolhe adicionais de cada componente do combo, um por vez.
  const [comboFlow, setComboFlow] = useState<{
    combo: Product;
    steps: { product: Product; label: string }[];
    index: number;
    collected: string[][];
    extrasPrice: number;
  } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [reorderDismissed, setReorderDismissed] = useState(false);
  // Múltiplos endereços por cliente (aditivo — não altera o auto-fill atual de `customers.address`)
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const {
    addresses: customerAddresses,
    setDefault: setCustomerAddressDefault,
    remove: removeCustomerAddress,
    update: updateCustomerAddress,
  } = useCustomerAddresses(customerId, company?.id ?? null);

  const applyCustomerAddress = useCallback((a: CustomerAddress) => {
    setNewAddressMode(false);
    setSelectedAddressId(a.id);
    setAddressLabel(a.label ?? '');
    setDeliveryAddress(a.address ?? ''); setDeliveryNumber(a.number ?? '');
    setDeliveryComplement(a.complement ?? ''); setDeliveryNeighborhood(a.neighborhood ?? '');
    setDeliveryReference(a.reference ?? ''); setDeliveryCity(a.city ?? ''); setDeliveryState(a.state ?? '');
  }, []);
  const clearDeliveryAddress = () => {
    setSelectedAddressId(null); setAddressLabel(''); setDeliveryAddress(''); setDeliveryNumber('');
    setDeliveryComplement(''); setDeliveryNeighborhood(''); setDeliveryReference('');
    setDeliveryCity(''); setDeliveryState(''); setSelectedNeighborhood('');
  };
  const handleCustomerPhoneChange = (phone: string) => {
    if (customerPhoneKey(phone) !== customerPhoneKey(customerPhone)) {
      customerLookupGeneration.current++;
      setCustomerId(null); setCustomerName(''); setCustomerCpf(''); setCustomerBirthDate('');
      clearDeliveryAddress(); setNewAddressMode(false);
      setShowNewCustomerPopup(false); setNewCustomerPromptedFor(null);
    }
    customerPhoneRef.current = customerPhoneKey(phone);
    setCustomerPhone(phone);
  };
  useEffect(() => {
    if (selectedAddressId || newAddressMode || !customerAddresses.length) return;
    applyCustomerAddress(customerAddresses.find(a => a.is_default) ?? customerAddresses[0]);
  }, [customerAddresses, selectedAddressId, newAddressMode, applyCustomerAddress]);

  // Optional group selections state
  
  const isMenuI9 = true;
  const [selectedGroupItems, setSelectedGroupItems] = useState<Record<string, Map<string, number>>>({});

  const brazilianStates = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
    'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
    'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
  ];
  // Check if current user is an admin of this company
  useEffect(() => {
    async function checkAdmin() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user || !company?.id) return;
      const { data } = await supabase
        .from('company_users')
        .select('id')
        .eq('user_id', session.user.id)
        .eq('company_id', company.id)
        .maybeSingle();
      setIsAdmin(!!data);
    }
    checkAdmin();
  }, [company?.id]);

  const menuLink = `${window.location.origin}/cardapio/${slug}`;
  const copyMenuLink = useCallback(() => {
    navigator.clipboard.writeText(menuLink);
    toast.success('Link copiado!');
  }, [menuLink]);

  function isValidCpf(cpf: string): boolean {
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(cpf.charAt(i)) * (10 - i);
    let rest = (sum * 10) % 11;
    if (rest === 10) rest = 0;
    if (rest !== parseInt(cpf.charAt(9))) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(cpf.charAt(i)) * (11 - i);
    rest = (sum * 10) % 11;
    if (rest === 10) rest = 0;
    return rest === parseInt(cpf.charAt(10));
  }

  function formatCpf(cpf: string): string {
    return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }

  function handleCpfChange(value: string) {
    // Only allow digits, dots and dash
    const digits = value.replace(/\D/g, '').slice(0, 11);
    // Auto-format as user types
    let formatted = digits;
    if (digits.length > 9) formatted = `${digits.slice(0,3)}.${digits.slice(3,6)}.${digits.slice(6,9)}-${digits.slice(9)}`;
    else if (digits.length > 6) formatted = `${digits.slice(0,3)}.${digits.slice(3,6)}.${digits.slice(6)}`;
    else if (digits.length > 3) formatted = `${digits.slice(0,3)}.${digits.slice(3)}`;
    setCustomerCpf(formatted);
  }

  const loading = companyLoading
    || productsLoading
    || settingsLoading
    || categoriesLoading
    || neighborhoodsLoading
    || hoursLoading
    || groupsLoading
    || paymentMethodsLoading;

  // Build category name -> id map for optional groups
  const categoryIdByName = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach(c => { map[c.name] = c.id; });
    return map;
  }, [categories]);

  // Build category name -> emoji map for MenuV2
  const categoryEmojiMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach(c => { if (c.emoji) map[c.name] = c.emoji; });
    return map;
  }, [categories]);

  // Build category name -> image map for MenuV2
  const categoryImageMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach(c => { if (c.imageUrl) map[c.name] = c.imageUrl; });
    return map;
  }, [categories]);

  // Build category name -> id map for subcategory lookup in MenuV2
  const categoryIdMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach(c => { map[c.name] = c.id; });
    return map;
  }, [categories]);

  // Floating photo animation enabled per establishment
  const floatingPhoto = settings.floatingPhoto;
  const terminology = useMemo(() => getCompanyTerminology(isFlorist), [isFlorist]);

  // Convert buttonColor hex to HSL for CSS variable override
  const buttonColorStyle = useMemo(() => {
    const hex = getPublicMenuColor(isFlorist, settings.buttonColor);
    if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return undefined;
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    const hsl = `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const fg = lum > 0.5 ? '0 0% 0%' : '0 0% 100%';
    return { '--primary': hsl, '--primary-foreground': fg } as React.CSSProperties;
  }, [isFlorist, settings.buttonColor]);

  // Get optional groups applicable to a specific product (with per-product overrides)
  function getGroupsForProduct(productId: string, productCategory: string): OptionalGroup[] {
    // Combos não usam grupos de opcionais (preço fixo, itens fixos).
    if (productId.startsWith('combo:')) return [];
    const catId = categoryIdByName[productCategory];
    return optionalGroups
      .filter(g => {
        if (!g.active) return false;
        if (g.waiterOnly) return false;
        if (g.productIds.includes(productId)) return true;
        if (catId && g.categoryIds.includes(catId)) return true;
        return false;
      })
      .map(g => {
        const override = g.productOverrides?.find(o => o.productId === productId);
        if (override && (override.minSelectOverride !== null || override.maxSelectOverride !== null)) {
          return {
            ...g,
            minSelect: override.minSelectOverride ?? g.minSelect,
            maxSelect: override.maxSelectOverride ?? g.maxSelect,
          };
        }
        return g;
      });
  }

  // Get applicable groups for the currently selected product, sorted by display_order
  const selectedProductGroups = useMemo(() => {
    if (!selectedProduct) return [];
    return getGroupsForProduct(selectedProduct.id, selectedProduct.category)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [selectedProduct, optionalGroups, categoryIdByName]);

  // Progress bar: mandatory groups completion (I9 only)
  const mandatoryGroups = selectedProductGroups.filter(g => g.minSelect > 0);
  const completedMandatory = mandatoryGroups.filter(g => {
    const sel = selectedGroupItems[g.id];
    let count = 0;
    if (sel) sel.forEach(q => { count += q; });
    return count >= g.minSelect;
  });
  const mandatoryProgress = mandatoryGroups.length > 0 ? Math.round((completedMandatory.length / mandatoryGroups.length) * 100) : 100;
  const allMandatoryComplete = completedMandatory.length === mandatoryGroups.length;
  // Floricultura: destino do item aparece depois dos adicionais, sem o assistente lateral.
  const useOptionalsWizard = !!settings.lateralScrollOptionals && !isFlorist;
  // Turnos de entrega personalizados da floricultura (por dia da semana).
  useEffect(() => {
    if (!isFlorist || !company?.id) return;
    fetchDeliveryShifts(company.id).then(setDeliveryShifts);
  }, [isFlorist, company?.id]);

  // Turnos do dia da semana, já sem os que a loja não consegue atender hoje.
  const slotsFor = (date: string, config = sameDay, now = sameDayNow) => selectableSlots(getSlotsForDate(deliveryShifts, date), date, config, now);
  const itemSlots = isFlorist && itemDestination.date ? slotsFor(itemDestination.date) : undefined;
  const slotUnavailable = isFlorist && itemDestination.mode === 'delivery' && !!itemDestination.date && !!itemDestination.slot
    && !(itemSlots ?? []).includes(itemDestination.slot);
  const itemDestinationErrors = isFlorist && !comboFlow
    ? [...validateDestination(itemDestination, todaySP()), ...(slotUnavailable ? ['Esse turno não está mais disponível. Escolha outro turno ou data.'] : [])]
    : [];
  const noSlotsMessage = !itemDestination.date || itemDestination.date !== todaySP() || getSlotsForDate(deliveryShifts, itemDestination.date).length === 0
    ? undefined
    : !acceptsDeliveryToday(sameDay, sameDayNow)
      ? 'Não estamos mais recebendo pedidos de entrega para hoje. Selecione retirada na loja ou agende a entrega para outro dia.'
      : 'Turnos de entrega esgotados para hoje. Selecione retirada na loja ou agende a entrega para amanhã.';
  const floristNeighborhoods = useMemo(
    () => (isFlorist && settings.deliveryMode === 'neighborhood'
      ? getActiveNeighborhoods().map((n) => ({ name: n.neighborhoodName, fee: n.deliveryFee || 0 }))
      : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isFlorist, settings.deliveryMode, neighborhoods],
  );

  const addressNeighborhoodNames = resolveStoreNeighborhoodNames(getActiveNeighborhoods().map(n => n.neighborhoodName), (company as any)?.address_cep);
  const changeAddressNeighborhood = (name: string) => {
    setDeliveryNeighborhood(name);
    const match = getActiveNeighborhoods().find(n => normalizeNeighborhood(n.neighborhoodName) === normalizeNeighborhood(name));
    setSelectedNeighborhood(match?.id ?? '');
    setFieldErrors(prev => { const next = new Set(prev); next.delete('deliveryNeighborhood'); if (match) next.delete('selectedNeighborhood'); return next; });
  };

  // Reorder from localStorage (I9 only)
  const lastOrderKey = `lastOrder_${slug}`;
  const savedLastOrder = useMemo(() => {
    
    try {
      const raw = localStorage.getItem(lastOrderKey);
      if (!raw) return null;
      return JSON.parse(raw) as { items: { productName: string; productId: string; quantity: number; optionalNames: string[]; }[]; total: number };
    } catch { return null; }
  }, [lastOrderKey]);

  // ============================================================
  // Persistência do carrinho em andamento (sobrevive a troca de aba,
  // descarte de aba em background e refresh acidental).
  // Chave única por empresa. TTL de 24h.
  // ============================================================
  const draftKey = company?.id ? `menuDraft_${company.id}` : null;
  const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
  const [draftRestored, setDraftRestored] = useState(false);

  // Restaurar rascunho ao montar / quando a empresa carrega
  useEffect(() => {
    if (!draftKey || draftRestored || !products || products.length === 0) return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) {
        setDraftRestored(true);
        return;
      }
      const parsed = JSON.parse(raw) as {
        savedAt: number;
        cart: CartItem[];
        customerName?: string;
        customerPhone?: string;
        customerCpf?: string;
        customerBirthDate?: string;
        deliveryAddress?: string;
        deliveryNumber?: string;
        deliveryComplement?: string;
        deliveryNeighborhood?: string;
        deliveryReference?: string;
        deliveryCity?: string;
        deliveryState?: string;
        paymentMethod?: string;
        changeFor?: string;
        deliveryType?: 'pickup' | 'city' | 'interior' | 'neighborhood' | '';
        selectedNeighborhood?: string;
      };

      // TTL — descarta rascunho velho
      if (!parsed.savedAt || Date.now() - parsed.savedAt > DRAFT_TTL_MS) {
        localStorage.removeItem(draftKey);
        setDraftRestored(true);
        return;
      }

      // Revalida itens contra o catálogo atual (produto pode ter sido removido/desativado)
      const validCart = (parsed.cart || []).filter((item) => {
        const exists = products.find((p) => p.id === item.product?.id && p.active !== false);
        return !!exists;
      });

      if (validCart.length > 0) setCart(validCart);
      if (parsed.customerName) setCustomerName(parsed.customerName);
      if (parsed.customerPhone) setCustomerPhone(parsed.customerPhone);
      if (parsed.customerCpf) setCustomerCpf(parsed.customerCpf);
      if (parsed.customerBirthDate) setCustomerBirthDate(parsed.customerBirthDate);
      if (parsed.deliveryAddress) setDeliveryAddress(parsed.deliveryAddress);
      if (parsed.deliveryNumber) setDeliveryNumber(parsed.deliveryNumber);
      if (parsed.deliveryComplement) setDeliveryComplement(parsed.deliveryComplement);
      if (parsed.deliveryNeighborhood) setDeliveryNeighborhood(parsed.deliveryNeighborhood);
      if (parsed.deliveryReference) setDeliveryReference(parsed.deliveryReference);
      if (parsed.deliveryCity) setDeliveryCity(parsed.deliveryCity);
      if (parsed.deliveryState) setDeliveryState(parsed.deliveryState);
      if (parsed.paymentMethod) setPaymentMethod(parsed.paymentMethod);
      if (parsed.changeFor) setChangeFor(parsed.changeFor);
      if (parsed.deliveryType) setDeliveryType(parsed.deliveryType);
      if (parsed.selectedNeighborhood) setSelectedNeighborhood(parsed.selectedNeighborhood);

      if (validCart.length > 0) {
        toast.success('Seu pedido foi restaurado', { duration: 2500 });
        // Atualiza preços do rascunho para os valores vigentes do cadastro
        if (company?.id) {
          refreshCartPrices(validCart, company.id).then(({ cart: fresh, changed }) => {
            if (changed) {
              setCart(fresh);
              toast.info('Alguns preços foram atualizados pela loja.', { duration: 3500 });
            }
          });
        }
      }
    } catch {
      // payload corrompido — limpa
      try { localStorage.removeItem(draftKey); } catch {}
    } finally {
      setDraftRestored(true);
    }
  }, [draftKey, draftRestored, products]);

  // Ao voltar para a aba: recarrega o catálogo e confere preços do carrinho
  const cartRef = useRef(cart);
  cartRef.current = cart;
  useEffect(() => {
    if (!company?.id) return;
    const companyId = company.id;
    let lastRun = 0;
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastRun < 30000) return;
      lastRun = Date.now();
      refetchProductsSilent();
      const current = cartRef.current;
      if (current.length === 0) return;
      refreshCartPrices(current, companyId).then(({ cart: fresh, changed }) => {
        if (changed && cartRef.current === current) {
          setCart(fresh);
          toast.info('Alguns preços foram atualizados pela loja.', { duration: 3500 });
        }
      });
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [company?.id]);

  // Salvar rascunho sempre que carrinho ou campos de checkout mudarem
  useEffect(() => {
    if (!draftKey || !draftRestored) return;

    // Se carrinho está vazio e nenhum campo preenchido, remove rascunho
    const hasAnyData =
      cart.length > 0 ||
      customerName || customerPhone || customerCpf || customerBirthDate ||
      deliveryAddress || deliveryNumber || deliveryComplement || deliveryNeighborhood ||
      deliveryReference || deliveryCity || deliveryState ||
      paymentMethod || changeFor || deliveryType || selectedNeighborhood;

    if (!hasAnyData) {
      try { localStorage.removeItem(draftKey); } catch {}
      return;
    }

    try {
      const payload = {
        savedAt: Date.now(),
        cart,
        customerName,
        customerPhone,
        customerCpf,
        customerBirthDate,
        deliveryAddress,
        deliveryNumber,
        deliveryComplement,
        deliveryNeighborhood,
        deliveryReference,
        deliveryCity,
        deliveryState,
        paymentMethod,
        changeFor,
        deliveryType,
        selectedNeighborhood,
      };
      localStorage.setItem(draftKey, JSON.stringify(payload));
    } catch {
      // localStorage cheio ou indisponível — silencia
    }
  }, [
    draftKey, draftRestored,
    cart,
    customerName, customerPhone, customerCpf, customerBirthDate,
    deliveryAddress, deliveryNumber, deliveryComplement, deliveryNeighborhood,
    deliveryReference, deliveryCity, deliveryState,
    paymentMethod, changeFor, deliveryType, selectedNeighborhood,
  ]);

  useEffect(() => {
    if (!validCustomerPhone(customerPhone) || !company?.id) return;
    
    const cleanPhone = customerPhone.replace(/\D/g, '');
    customerPhoneRef.current = cleanPhone;
    const generation = ++customerLookupGeneration.current;

    const timer = setTimeout(async () => {
      try {
        const { data: res, error } = await supabase.functions.invoke('public-customer', {
          body: { action: 'lookup', company_id: company.id, phone: cleanPhone },
        });
        if (generation !== customerLookupGeneration.current || customerPhoneRef.current !== cleanPhone) return;
        const data = (res as any)?.customer as any;

        if (data && !error) {
          // Captura o ID do cliente para a feature de múltiplos endereços (aditivo)
          if (data.id) setCustomerId(data.id);
          // Auto-fill customer data
          if (data.name && !customerName) setCustomerName(data.name);
          if (data.cpf && !customerCpf) setCustomerCpf(data.cpf);
          if ((data as any).birth_date && !customerBirthDate) {
            const bd = (data as any).birth_date;
            // Convert from YYYY-MM-DD to DD/MM/YYYY
            const parts = bd.split('-');
            if (parts.length === 3) setCustomerBirthDate(`${parts[2]}/${parts[1]}/${parts[0]}`);
          }
          if (data.city && !deliveryCity) setDeliveryCity(data.city);
          if (data.state && !deliveryState) setDeliveryState(data.state);

          // Parse structured address for i9 format: "Logradouro, Número - Complemento - Bairro | Ref: Referência"
          if (data.address) {
            const addr = data.address;
            // Split by " | Ref: " to get reference
            const [mainPart, refPart] = addr.split(/\s*\|\s*Ref:\s*/);
            if (refPart && !deliveryReference) setDeliveryReference(refPart.trim());

            // Split main part by " - " to get bairro
            const dashParts = mainPart.split(/\s*-\s*/);
            if (dashParts.length >= 2) {
              // Last part is bairro
              const bairro = dashParts.pop()?.trim() || '';
              if (bairro && !deliveryNeighborhood) setDeliveryNeighborhood(bairro);
              // If there's a complement (middle part)
              if (dashParts.length >= 2) {
                const complement = dashParts.pop()?.trim() || '';
                if (complement && !deliveryComplement) setDeliveryComplement(complement);
              }
              // Remaining is "Logradouro, Número"
              const streetNum = dashParts.join(' - ');
              const commaIdx = streetNum.lastIndexOf(',');
              if (commaIdx > 0) {
                const street = streetNum.substring(0, commaIdx).trim();
                const num = streetNum.substring(commaIdx + 1).trim();
                if (street && !deliveryAddress) setDeliveryAddress(street);
                if (num && !deliveryNumber) setDeliveryNumber(num);
              } else {
                if (streetNum && !deliveryAddress) setDeliveryAddress(streetNum);
              }
            } else {
              if (mainPart && !deliveryAddress) setDeliveryAddress(mainPart);
            }
          } else if (data.address && !deliveryAddress) {
            setDeliveryAddress(data.address);
          }


          toast.success('Dados carregados automaticamente!', { duration: 2000 });
        } else if (!error && isFlorist && newCustomerPromptedFor !== cleanPhone) {
          // Primeira compra na loja: popup de boas-vindas (somente floricultura)
          setNewCustomerPromptedFor(cleanPhone);
          setShowNewCustomerPopup(true);
        }
      } catch (error) {
        console.error('Error loading customer:', error);
      }
    }, 500);

    return () => { clearTimeout(timer); customerLookupGeneration.current++; };
  }, [customerPhone, company?.id]);

  const baseMenuProducts = getMenuProducts();
  const newProducts = getNewProducts();

  // Combos → vira "Product" virtual por categoria vinculada (apenas combos ativos e visíveis no cardápio).
  const comboProducts: Product[] = useMemo(() => {
    if (!combos || combos.length === 0) return [];
    const idToName = new Map(categories.map(c => [c.id, c.name] as const));
    const out: Product[] = [];
    for (const combo of combos) {
      if (!combo.active || !combo.menu_item) continue;
      const catNames = combo.category_ids.map(cid => idToName.get(cid)).filter((n): n is string => !!n);
      const targets = catNames.length > 0 ? catNames : [];
      for (const catName of targets) {
        out.push({
          id: `combo:${combo.id}`,
          name: combo.name,
          price: Number(combo.price) || 0,
          category: catName,
          description: combo.description || undefined,
          imageUrl: combo.image_url || undefined,
          active: true,
          companyId: combo.company_id,
          menuItem: true,
          isCombo: true,
        });
      }
    }
    return out;
  }, [combos, categories]);

  const activeProducts: Product[] = useMemo(
    () => [...baseMenuProducts, ...comboProducts],
    [baseMenuProducts, comboProducts]
  );

  // Wrapper: para combos, abre fluxo passo-a-passo (escolha de adicionais por componente).
  const handleProductSelect = useCallback((product: Product) => {
    if (product.isCombo) {
      const comboId = product.id.replace(/^combo:/, '');
      const combo = combos.find(c => c.id === comboId);
      if (!combo) return;

      // Monta a lista de etapas: 1 etapa por unidade de cada componente que tenha
      // grupos de opcionais aplicáveis. Componentes sem opcionais não geram etapa
      // (entram no nome do combo apenas, sem perguntas ao cliente).
      const steps: { product: Product; label: string }[] = [];
      const stepsLabelsForSummary: string[] = [];
      for (const item of combo.items) {
        const compProduct = products.find(p => p.id === item.product_id);
        if (!compProduct) continue;
        const groups = getGroupsForProduct(compProduct.id, compProduct.category);
        const qty = Math.max(1, Math.floor(item.quantity || 1));
        for (let i = 0; i < qty; i++) {
          const label = qty > 1
            ? `${compProduct.name} (${i + 1} de ${qty})`
            : compProduct.name;
          if (groups.length > 0) {
            steps.push({ product: compProduct, label });
          } else {
            // Sem opcionais: registra direto no resumo do combo.
            stepsLabelsForSummary.push(label);
          }
        }
      }

      if (steps.length === 0) {
        // Combo sem nenhum componente com opcionais → adiciona direto ao carrinho.
        const lines = stepsLabelsForSummary.map(l => `• ${l}`);
        const newItem: CartItem = {
          product,
          quantity: 1,
          selectedOptionals: [],
          groupedOptionalNames: lines.length > 0 ? lines : undefined,
          notes: undefined,
        };
        setCart(prev => [...prev, newItem]);
        setLastAddedItem(newItem);
        setShowAddedToCart(true);
        return;
      }

      // Pré-popula `collected` com as linhas dos componentes sem opcionais.
      const preCollected: string[][] = stepsLabelsForSummary.map(l => [`• ${l}`]);

      setComboFlow({ combo: product, steps, index: 0, collected: preCollected, extrasPrice: 0 });
      setSelectedOptionals([]);
      setSelectedGroupItems({});
      setItemNotes('');
      setSelectedProduct(steps[0].product);
      return;
    }
    setSelectedOptionals([]);
    setSelectedGroupItems({});
    setItemNotes('');
    setSelectedProduct(product);
  }, [combos, products, optionalGroups, categoryIdByName]);

  const validReorder = useMemo(() => {
    if (!savedLastOrder || reorderDismissed) return null;
    const validItems = savedLastOrder.items.filter(item =>
      activeProducts.some(p => p.id === item.productId)
    );
    if (validItems.length === 0) return null;
    return { ...savedLastOrder, items: validItems };
  }, [savedLastOrder, activeProducts, reorderDismissed]);

  function handleReorder() {
    if (!validReorder) return;
    const newCart: CartItem[] = [];
    for (const item of validReorder.items) {
      const product = activeProducts.find(p => p.id === item.productId);
      if (!product) continue;
      newCart.push({ product, quantity: item.quantity, selectedOptionals: [], notes: undefined });
    }
    setCart(prev => [...prev, ...newCart]);
    setReorderDismissed(true);
    localStorage.removeItem(lastOrderKey);
    toast.success('Itens adicionados ao carrinho!');
  }

  function dismissReorder() {
    setReorderDismissed(true);
    localStorage.removeItem(lastOrderKey);
  }

  // Get categories in the order defined by the store owner
  // Use the sorted categories from useCategories hook, fallback to product categories
  const orderedCategoryNames = categories.map(c => c.name);
  const productCategorySet = new Set(activeProducts.map((p) => p.category));

  // Filter to only categories that have active products, maintaining the configured order
  const productCategories = orderedCategoryNames.filter(catName => productCategorySet.has(catName));

  // Also include any product categories not in the categories table at all (edge case).
  // IMPORTANT: compare against allCategories (unfiltered) so categories hidden from the
  // public menu (menu_item=false) are NOT re-added as "unconfigured".
  const knownCategoryNames = new Set(allCategories.map(c => c.name));
  const unconfiguredCategories = [...productCategorySet].filter(cat => !knownCategoryNames.has(cat));
  const allOrderedCategories = [...productCategories, ...unconfiguredCategories];
  
  // Filter products based on selected category and search
  const filteredProducts = activeProducts.filter((product) => {
    const matchesCategory = !selectedCategory || product.category === selectedCategory;
    const matchesSearch = !searchQuery || 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Group products by category, then order groups by the configured category order
  const productsByCategory = filteredProducts.reduce((acc, product) => {
    if (!acc[product.category]) acc[product.category] = [];
    acc[product.category].push(product);
    return acc;
  }, {} as Record<string, Product[]>);
  
  // Create ordered entries based on configured category order
  const groupedProducts: [string, Product[]][] = allOrderedCategories
    .filter(catName => productsByCategory[catName])
    .map(catName => [catName, productsByCategory[catName]]);

  function toggleOptional(optional: ProductOptional) {
    setSelectedOptionals((prev) =>
      prev.find((o) => o.id === optional.id)
        ? prev.filter((o) => o.id !== optional.id)
        : [...prev, optional]
    );
  }

  function toggleGroupItem(groupId: string, itemId: string, maxSelect: number) {
    const effectiveMax = maxSelect > 0 ? maxSelect : Infinity;
    setSelectedGroupItems(prev => {
      const current = new Map(prev[groupId] || []);
      const currentQty = current.get(itemId) || 0;
      if (currentQty > 0) {
        current.delete(itemId);
      } else {
        let totalSel = 0;
        current.forEach(q => { totalSel += q; });
        if (effectiveMax === 1) {
          current.clear();
          current.set(itemId, 1);
        } else if (totalSel >= effectiveMax) {
          toast.error(`Máximo ${effectiveMax} seleções neste grupo`);
          return prev;
        } else {
          current.set(itemId, 1);
        }
      }
      return { ...prev, [groupId]: current };
    });
  }

  function changeGroupItemQtyMenu(groupId: string, itemId: string, delta: number, maxSelect: number, maxPerItem: number) {
    const maxGroup = maxSelect > 0 ? maxSelect : Infinity;
    setSelectedGroupItems(prev => {
      const cur = new Map(prev[groupId] || []);
      const currentQty = cur.get(itemId) || 0;
      const newQty = currentQty + delta;
      if (newQty <= 0) {
        cur.delete(itemId);
      } else if (newQty > maxPerItem) {
        toast.error(`Máximo ${maxPerItem} por item`);
        return prev;
      } else {
        let prevTotal = 0;
        (prev[groupId] || new Map()).forEach(q => { prevTotal += q; });
        const totalSel = prevTotal - currentQty + newQty;
        if (totalSel > maxGroup) {
          toast.error(`Máximo ${maxGroup} no grupo`);
          return prev;
        }
        cur.set(itemId, newQty);
      }
      return { ...prev, [groupId]: cur };
    });
  }

  function addToCart(repeatCount: number = 1, notesList?: string[]) {
    if (!selectedProduct) return;
    const times = Math.max(1, Math.floor(repeatCount || 1));

    // Validate min selections for optional groups
    for (const group of selectedProductGroups) {
      const selected = selectedGroupItems[group.id];
      let count = 0;
      if (selected) selected.forEach(q => { count += q; });
      if (group.minSelect > 0 && count < group.minSelect) {
        toast.error(`Selecione pelo menos ${group.minSelect} item(ns) em "${group.name}"`);
        return;
      }
    }

    // Collect selected group items as ProductOptional-like objects
    const groupOptionals: ProductOptional[] = [];
    const groupedOptionalNames: string[] = [];
    for (const group of selectedProductGroups) {
      const selected = selectedGroupItems[group.id];
      if (!selected) continue;
      const pickedItems: { name: string; price: number }[] = [];
      for (const item of group.items) {
        const qty = selected.get(item.id) || 0;
        if (qty > 0) {
          for (let i = 0; i < qty; i++) {
            groupOptionals.push({
              id: item.id,
              productId: selectedProduct.id,
              name: item.name,
              price: item.price,
              type: 'extra',
              active: true,
            });
          }
          pickedItems.push({ name: qty > 1 ? `${qty}x ${item.name}` : item.name, price: item.price * qty });
        }
      }
      if (pickedItems.length > 0) {
        const itemsStr = pickedItems.map(i => i.price > 0 ? `${i.name} R$${i.price.toFixed(2)}` : i.name).join(', ');
        groupedOptionalNames.push(`${group.name}: ${itemsStr}`);
      }
    }

    // Merge old-style optionals + group optionals
    const allOptionals = [...selectedOptionals, ...groupOptionals];

    // Also include old-style selectedOptionals in groupedOptionalNames
    if (selectedOptionals.length > 0) {
      const oldStyleStr = selectedOptionals.map(o => 
        o.price > 0 ? `${o.name} R$${o.price.toFixed(2)}` : o.name
      ).join(', ');
      groupedOptionalNames.push(`Adicionais: ${oldStyleStr}`);
    }

    // === Fluxo de combo: agrupa as escolhas deste componente e avança/finaliza. ===
    if (comboFlow) {
      const current = comboFlow.steps[comboFlow.index];
      const block = [`• ${current.label}`, ...groupedOptionalNames.map(l => `   ${l}`)];
      const newCollected = [...comboFlow.collected, block];

      // Soma os adicionais pagos desta etapa (grupos + antigos)
      const stepExtras =
        groupOptionals.reduce((s, o) => s + (o.price || 0), 0) +
        selectedOptionals.reduce((s, o) => s + (o.price || 0), 0);
      const newExtrasPrice = comboFlow.extrasPrice + stepExtras;

      // Limpa seleções para a próxima etapa
      setSelectedOptionals([]);
      setSelectedGroupItems({});
      setItemNotes('');

      const nextIndex = comboFlow.index + 1;
      if (nextIndex < comboFlow.steps.length) {
        setComboFlow({ ...comboFlow, index: nextIndex, collected: newCollected, extrasPrice: newExtrasPrice });
        setSelectedProduct(comboFlow.steps[nextIndex].product);
        return;
      }

      // Última etapa: monta o item do combo no carrinho
      const comboLines = newCollected.flat();
      const comboPaidExtras: ProductOptional[] = newExtrasPrice > 0
        ? [{
            id: `${comboFlow.combo.id}:paid-extras`,
            productId: comboFlow.combo.id,
            name: 'Adicionais pagos do combo',
            price: newExtrasPrice,
            type: 'extra',
            active: true,
          }]
        : [];
      const makeComboItem = (): CartItem => ({
        product: comboFlow.combo,
        quantity: 1,
        selectedOptionals: comboPaidExtras.map(o => ({ ...o })),
        groupedOptionalNames: comboLines.length > 0 ? [...comboLines] : undefined,
        notes: undefined,
      });
      const comboItems = Array.from({ length: times }, (_, i) => {
        const item = makeComboItem();
        const perNote = (notesList?.[i] ?? '').trim();
        return { ...item, notes: perNote || undefined };
      });
      setCart(prev => [...prev, ...comboItems]);
      setLastAddedItem(comboItems[0]);
      setSelectedProduct(null);
      setComboFlow(null);
      setShowAddedToCart(true);
      return;
    }

    if (stockBlocked([...cart, { product: selectedProduct, quantity: times }])) return;

    let floristDestination: FloristDestination | undefined;
    if (isFlorist) {
      const errs = itemDestinationErrors;
      if (errs.length > 0) { toast.error(errs[0]); return; }
      const d = { ...itemDestination } as FloristDestination;
      if (d.mode === 'delivery') {
        const nb = floristNeighborhoods.find((n) => n.name.toLowerCase() === (d.neighborhood || '').trim().toLowerCase());
        d.fee = nb ? nb.fee : (settings.deliveryFeeCity || 0);
        // "Para mim mesmo": já preenche o endereço do cadastro final
        if (d.forWhom === 'self') {
          if (!deliveryAddress) setDeliveryAddress(d.street || '');
          if (!deliveryNumber) setDeliveryNumber(d.number || '');
          if (!deliveryComplement) setDeliveryComplement(d.complement || '');
          if (!deliveryNeighborhood) setDeliveryNeighborhood(d.neighborhood || '');
          if (!deliveryReference) setDeliveryReference(d.reference || '');
        }
      }
      floristDestination = d;
    }

    const newItems = Array.from({ length: times }, (_, i): CartItem => {
      const perNote = (notesList?.[i] ?? itemNotes ?? '').trim();
      return {
        floristDestination,
        product: selectedProduct,
        quantity: 1,
        selectedOptionals: allOptionals.map(o => ({ ...o })),
        groupedOptionalNames: groupedOptionalNames.length > 0 ? [...groupedOptionalNames] : undefined,
        notes: perNote || undefined,
      };
    });
    setCart((prev) => [...prev, ...newItems]);
    setLastAddedItem(newItems[0]);
    setSelectedProduct(null);
    setSelectedOptionals([]);
    setSelectedGroupItems({});
    setItemNotes('');
    setItemDestination({});
    setShowAddedToCart(true);
  }

  function updateQuantity(index: number, delta: number) {
    // Ao aumentar a quantidade de um item que tem grupos de adicionais,
    // reabrir o seletor de adicionais para que o cliente escolha
    // (o novo item será adicionado como linha separada no carrinho).
    if (delta > 0) {
      const item = cart[index];
      if (item && stockBlocked([...cart, { product: item.product, quantity: delta }])) return;
      if (item) {
        const groupsForItem = getGroupsForProduct(item.product.id, item.product.category);
        const hasOptionals = groupsForItem.length > 0 ||
          (item.product.optionals && item.product.optionals.filter(o => o.active).length > 0);
        if (hasOptionals) {
          setShowAddedToCart(false);
          setSelectedOptionals([]);
          setSelectedGroupItems({});
          setItemNotes('');
          setSelectedProduct(item.product);
          return;
        }
      }
    }
    setCart((prev) =>
      prev
        .map((item, i) =>
          i === index ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(index: number) {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }

  function duplicateCartItem(index: number) {
    if (cart[index] && stockBlocked([...cart, { product: cart[index].product, quantity: 1 }])) return;
    setCart((prev) => {
      const item = prev[index];
      if (!item) return prev;
      // Deep-copy selectedOptionals para evitar referências compartilhadas
      const copy: CartItem = {
        ...item,
        quantity: 1,
        selectedOptionals: item.selectedOptionals.map((o) => ({ ...o })),
        groupedOptionalNames: item.groupedOptionalNames ? [...item.groupedOptionalNames] : undefined,
      };
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      return next;
    });
  }

  function buildCartItemOptionalsText(item: CartItem): string {
    if (item.groupedOptionalNames && item.groupedOptionalNames.length > 0) {
      return item.groupedOptionalNames.join(' | ');
    }

    if (item.selectedOptionals.length > 0) {
      return item.selectedOptionals
        .map((optional) => optional.price > 0 ? `${optional.name} R$${optional.price.toFixed(2)}` : optional.name)
        .join(', ');
    }

    return '';
  }

  function buildCartItemDisplayName(item: CartItem): string {
    const optionalsText = buildCartItemOptionalsText(item);
    return optionalsText ? `${item.product.name} (${optionalsText})` : item.product.name;
  }

  function calculateItemTotal(item: CartItem): number {
    const optionalsTotal = item.selectedOptionals.reduce((sum, opt) => sum + opt.price, 0);
    return (item.product.price + optionalsTotal) * item.quantity;
  }

  // Calculate delivery fee based on type
  const getBaseDeliveryFee = () => {
    if (deliveryType === 'pickup') return 0;
    if (deliveryType === 'city') return settings.deliveryFeeCity || 0;
    if (deliveryType === 'interior') return settings.deliveryFeeInterior || 0;
    if (deliveryType === 'neighborhood' && selectedNeighborhood) {
      const neighborhood = getActiveNeighborhoods().find(n => n.id === selectedNeighborhood);
      return neighborhood?.deliveryFee || 0;
    }
    return 0;
  };

  const cartTotal = cart.reduce((sum, item) => sum + calculateItemTotal(item), 0);
  const baseDeliveryFee = getBaseDeliveryFee();
  const isFreeDelivery =
    deliveryType !== 'pickup' &&
    settings.freeDeliveryEnabled &&
    settings.freeDeliveryMinOrder > 0 &&
    cartTotal >= settings.freeDeliveryMinOrder;
  const freeDeliveryRemaining =
    deliveryType !== 'pickup' &&
    settings.freeDeliveryEnabled &&
    settings.freeDeliveryMinOrder > 0 &&
    cartTotal < settings.freeDeliveryMinOrder
      ? settings.freeDeliveryMinOrder - cartTotal
      : 0;
  const baseFee = isFreeDelivery ? 0 : baseDeliveryFee;

  // Cupom aplicado (encapsulado SOMENTE neste fluxo do cardápio público)
  const couponResult = appliedCoupon ? computeCouponDiscount(appliedCoupon, cartTotal) : null;
  const discountAmount = couponResult?.eligible ? couponResult.discountAmount : 0;
  // Floricultura: uma taxa por endereço de entrega distinto do carrinho.
  const floristHasDest = isFlorist && cart.some((c) => c.floristDestination);
  const floristDeliveryCount = floristHasDest
    ? new Set(cart.filter((c) => c.floristDestination?.mode === 'delivery').map((c) => destinationKey(c.floristDestination))).size
    : 0;
  const floristFee = floristHasDest ? totalDeliveryFee(cart.map((c) => c.floristDestination)) : 0;
  const floristFreeDelivery = floristHasDest && settings.freeDeliveryEnabled && settings.freeDeliveryMinOrder > 0 && cartTotal >= settings.freeDeliveryMinOrder;
  const deliveryFee = floristHasDest ? (floristFreeDelivery ? 0 : floristFee) : baseFee;
  const orderTotal = Math.max(0, cartTotal - discountAmount) + deliveryFee;

  // Cupons públicos para banner + auto-aplicação
  const { coupons: publicCoupons } = usePublicCoupons(company?.id);

  // Auto-aplica o melhor cupom elegível quando o cliente abre o carrinho
  useEffect(() => {
    if (!isCartOpen) return;
    if (appliedCoupon || autoCouponApplied) return;
    if (!publicCoupons || publicCoupons.length === 0 || cart.length === 0) return;
    const eligible = publicCoupons
      .filter((c) => c.auto_apply !== false)
      .map((c) => ({ c, r: computeCouponDiscount(c, cartTotal) }))
      .filter((x) => x.r.eligible)
      .sort((a, b) => b.r.discountAmount - a.r.discountAmount);
    if (eligible.length > 0) {
      setAppliedCoupon(eligible[0].c);
      setCouponInput(eligible[0].c.code);
      setAutoCouponApplied(true);
    }
  }, [isCartOpen, publicCoupons, cart.length, cartTotal, appliedCoupon, autoCouponApplied]);

  async function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) { setCouponError('Digite um código'); return; }
    if (!company?.id) { setCouponError('Aguarde o carregamento da loja'); return; }

    // 1) Tenta achar entre os cupons públicos já carregados
    let found: Coupon | null = publicCoupons.find((c) => c.code.toUpperCase() === code) || null;

    // 2) Se não achou (ex.: cupom SECRETO), consulta o banco direto pelo código
    if (!found) {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .eq('company_id', company.id)
        .eq('active', true)
        .ilike('code', code)
        .maybeSingle();
      if (error) {
        setCouponError('Erro ao validar cupom. Tente novamente.');
        setAppliedCoupon(null);
        return;
      }
      found = (data as Coupon | null) || null;
    }

    if (!found) { setCouponError('Cupom inválido ou expirado'); setAppliedCoupon(null); return; }
    const res = computeCouponDiscount(found, cartTotal);
    if (!res.eligible) { setCouponError(res.reason || 'Cupom indisponível'); setAppliedCoupon(null); return; }
    setAppliedCoupon(found);
    setCouponError(null);
    toast.success(`Cupom ${found.code} aplicado!`);
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError(null);
    setAutoCouponApplied(true); // não re-auto-aplica até o usuário reabrir
  }

  const cartItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  async function sendToWhatsApp() {
    // Prevent double submission
    if (isSubmitting) return;
    
    // Check if store is open or scheduling is enabled
    if (!canOrder) {
      toast.error('Estabelecimento fechado no momento');
      return;
    }
    if (stockBlocked(cart)) return;

    // Collect all field errors at once
    const errors = new Set<string>();
    if (!validCheckoutPhone(customerPhone)) errors.add('customerPhone');
    if (!customerName.trim()) {
      errors.add('customerName');
    } else {
      const nameParts = customerName.trim().split(/\s+/);
      if (nameParts.length < 2 || nameParts.some(p => p.length < 2)) errors.add('customerName');
    }
    const cleanCpf = customerCpf.replace(/\D/g, '');
    if (!cleanCpf || cleanCpf.length !== 11 || !isValidCpf(cleanCpf)) errors.add('customerCpf');
    const isStructuredAddress = true;
    if (isStructuredAddress) {
      const bdDigits = customerBirthDate.replace(/\D/g, '');
      if (bdDigits.length !== 8) {
        errors.add('customerBirthDate');
      } else {
        const bdDay = parseInt(bdDigits.slice(0, 2));
        const bdMonth = parseInt(bdDigits.slice(2, 4));
        const bdYear = parseInt(bdDigits.slice(4, 8));
        if (bdMonth < 1 || bdMonth > 12 || bdDay < 1 || bdDay > 31 || bdYear < 1900 || bdYear > new Date().getFullYear()) {
          errors.add('customerBirthDate');
        }
      }
      if (!deliveryAddress.trim()) errors.add('deliveryAddress');
      if (!deliveryNumber.trim()) errors.add('deliveryNumber');
      if (!deliveryNeighborhood.trim()) errors.add('deliveryNeighborhood');
      if (!deliveryReference.trim()) errors.add('deliveryReference');
    } else {
      if (!deliveryAddress.trim()) errors.add('deliveryAddress');
      if (!deliveryCity.trim()) errors.add('deliveryCity');
      if (!deliveryState) errors.add('deliveryState');
    }
    if (!deliveryType) errors.add('deliveryType');
    if (deliveryType === 'neighborhood' && !selectedNeighborhood) errors.add('selectedNeighborhood');
    if (!paymentMethod) errors.add('paymentMethod');
    if (cart.length === 0) errors.add('cart');

    // Floricultura: cada item já traz seu destino validado no momento de adicionar.
    const floristItemsWithDest = isFlorist ? cart.filter((c) => c.floristDestination) : [];
    const floristDestKeys = Array.from(new Set(floristItemsWithDest.map((c) => destinationKey(c.floristDestination))));
    if (isFlorist && floristItemsWithDest.length > 0) {
      errors.delete('deliveryType');
      errors.delete('selectedNeighborhood');
    }
    const giftErrors: string[] = [];
    if (giftErrors.length > 0) errors.add('gift');

    if (errors.size > 0) {
      setFieldErrors(errors);
      toast.error(giftErrors[0] || 'Preencha todos os campos obrigatórios destacados em vermelho');
      return;
    }
    const giftLine = isFlorist
      ? (floristItemsWithDest.length > 0
          ? floristDestKeys.map((k, i) => {
              const items = floristItemsWithDest.filter((c) => destinationKey(c.floristDestination) === k);
              return `DESTINO ${i + 1}: ${describeDestination(items[0].floristDestination!)} | Itens: ${items.map((c) => `${c.quantity}x ${c.product.name}`).join(', ')}`;
            }).join(' || ')
          : [
              `Agendado: ${gift.scheduledDate!.split('-').reverse().join('/')} ${gift.scheduledSlot}`,
              gift.isGift ? `PRESENTE para ${gift.recipientName!.trim()} (${gift.recipientPhone})${gift.allowNotify ? '' : ' - SURPRESA, não avisar'}` : '',
              gift.isGift && gift.cardIncluded ? `Cartão: "${gift.cardMessage!.trim()}"` : '',
            ].filter(Boolean).join(' | '))
      : '';
    setFieldErrors(new Set());

    // Use company phone or settings phone
    const phoneToUse = company?.phone || settings.storePhone;

    if (!phoneToUse) {
      toast.error('Número do WhatsApp da loja não configurado');
      return;
    }

    // Build full address - only for delivery, not pickup
    let fullAddress = '';
    if (deliveryType !== 'pickup') {
      const isStructuredAddr = true;
      if (isStructuredAddr) {
        fullAddress = `${deliveryAddress}, ${deliveryNumber}`;
        if (deliveryComplement.trim()) fullAddress += ` - ${deliveryComplement.trim()}`;
        fullAddress += ` - ${deliveryNeighborhood}`;
        fullAddress += ` | Ref: ${deliveryReference}`;
      } else {
        fullAddress = deliveryAddress;
        if (deliveryCity) fullAddress += ` - ${deliveryCity}`;
        if (deliveryState) fullAddress += `/${deliveryState}`;
      }
    }

    // Get delivery type label
    let deliveryTypeLabel = 'Retirada';
    if (isFlorist && floristItemsWithDest.length > 0) {
      const n = floristDestKeys.filter((k) => k.startsWith('delivery|')).length;
      deliveryTypeLabel = n > 0 ? `Entrega em ${n} endereço(s)` : 'Retirada na loja';
    }
    if (isFlorist && floristItemsWithDest.length > 0) { /* já definido acima */ }
    else if (deliveryType === 'city') deliveryTypeLabel = 'Entrega Cidade';
    else if (deliveryType === 'interior') deliveryTypeLabel = 'Entrega Interior';
    else if (!isFlorist && deliveryType === 'neighborhood' && selectedNeighborhood) {
      const neighborhood = getActiveNeighborhoods().find(n => n.id === selectedNeighborhood);
      deliveryTypeLabel = `Entrega ${neighborhood?.neighborhoodName || 'Bairro'}`;
    }

    // Cardápio público fica em aba aberta por horas (cliente navega, decide,
    // volta depois). Sem isso, um pedido podia ser enviado com o bundle JS
    // antigo em memória mesmo horas após um novo deploy — ex.: um fix de
    // pagamento/troco que já estava no ar, mas a aba nunca recarregou pra
    // pegá-lo. Confere a versão publicada antes de gravar o pedido.
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(`/index.html?_=${Date.now()}`, { cache: 'no-store', signal: controller.signal });
      clearTimeout(timeout);
      const html = await res.text();
      const latestMatch = html.match(/assets\/index-[\w-]+\.js/);
      const currentScript = document.querySelector('script[src*="assets/index-"]');
      const currentSrc = currentScript?.getAttribute('src') || '';
      if (latestMatch && currentSrc && !currentSrc.includes(latestMatch[0])) {
        toast.error(`Uma nova versão do ${terminology.menuLower} chegou. Atualizando a página — é só confirmar o pedido de novo.`);
        setTimeout(() => window.location.reload(), 1200);
        return;
      }
    } catch {
      // Rede lenta/instável: não bloqueia o pedido por causa da checagem.
    }

    // Trava de preço: confere valores do carrinho com o cadastro atual
    if (company?.id) {
      setIsSubmitting(true);
      const { cart: freshCart, changed } = await refreshCartPrices(cart, company.id);
      if (changed) {
        setCart(freshCart);
        setIsSubmitting(false);
        toast.warning('A loja atualizou alguns preços. Confira o novo total e confirme o pedido novamente.', { duration: 6000 });
        return;
      }
    }

    // Save order to database
    setIsSubmitting(true);
    try {
      if (!company?.id) throw new Error('Loja não encontrada');
      // Fresh read: an already-open cart must respect an operator's closure too.
      const override = await fetchStoreAvailability(company.id);
      if (!effectiveStoreOpen(isOpen, override) && !effectiveSchedulingToday(schedulingEnabled, override)) {
        setIsSubmitting(false);
        toast.error('Estabelecimento fechado no momento');
        return;
      }
      // Floricultura: o carrinho pode ter ficado aberto; confere de novo os turnos de entrega.
      if (isFlorist) {
        const config = await fetchSameDayConfig(company.id);
        const expired = cart.find((c) => {
          const d = c.floristDestination;
          return d?.mode === 'delivery' && !!d.date && !slotsFor(d.date, config, new Date()).includes(d.slot || '');
        });
        if (expired) {
          setIsSubmitting(false);
          toast.error(`O turno de entrega de "${expired.product.name}" não está mais disponível. Remova o item e escolha outro turno ou data.`, { duration: 8000 });
          return;
        }
      }
      // Validação/sanitização dos dados do cliente antes de persistir
      const publicOrderSchema = z.object({
        customerName: z.string().trim().min(2, 'Nome inválido').max(100, 'Nome muito longo'),
        customerPhone: z.string().trim().regex(/^[\d\s()+-]{10,20}$/, 'Telefone inválido').optional().or(z.literal('')),
        deliveryAddress: z.string().trim().max(500, 'Endereço muito longo').optional().or(z.literal('')),
        paymentMethod: z.string().trim().min(1).max(50),
      });
      const validation = publicOrderSchema.safeParse({
        customerName,
        customerPhone,
        deliveryAddress: fullAddress,
        paymentMethod,
      });
      if (!validation.success) {
        setIsSubmitting(false);
        toast.error(validation.error.issues[0]?.message || 'Dados inválidos');
        return;
      }
      const safe = validation.data;

      const { data: newOrder, error: orderError } = await supabase
        .from('orders')
        .insert({
          customer_name: safe.customerName,
          customer_phone: safe.customerPhone || null,
          delivery_address: safe.deliveryAddress || null,
          notes: `Pagamento: ${paymentMethod}${(() => { const pm = activePaymentMethods.find(m => m.name === paymentMethod); return pm?.pix_key ? ` (Chave PIX: ${pm.pix_key})` : ''; })()}${changeFor.trim() ? ` (Troco para R$ ${changeFor.trim()})` : ''} | ${deliveryTypeLabel}${deliveryFee > 0 ? ` (R$ ${deliveryFee.toFixed(2)})` : ''}${giftLine ? ` | ${giftLine}` : ''}`,
          total: orderTotal,
          status: 'pending',
          company_id: company?.id || null,
          coupon_code: appliedCoupon?.code || null,
          discount_amount: discountAmount,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Save order items
      const orderItems = cart.map((item) => {
        // Anexa marcador [DESC] em notes para o auto_printer renderizar a descrição no recibo.
        // Aplicado para qualquer loja em que a categoria do produto tenha print_description ligado.
        let itemNotes = item.notes || null;
        if (isFlorist && item.floristDestination) {
          const idx = floristDestKeys.indexOf(destinationKey(item.floristDestination)) + 1;
          const tag = `DESTINO ${idx}: ${describeDestination(item.floristDestination)}`;
          itemNotes = itemNotes ? `${itemNotes} | ${tag}` : tag;
        }
        if (item.product.description) {
          const cat = categories.find((c) => c.name === item.product.category);
          if (cat?.printDescription) {
            const descMarker = `[DESC]${item.product.description}[/DESC]`;
            itemNotes = itemNotes ? `${itemNotes} | ${descMarker}` : descMarker;
          }
        }
        return {
          order_id: newOrder.id,
          product_id: item.product.isCombo ? null : item.product.id,
          name: buildCartItemDisplayName(item),
          quantity: item.quantity,
          price: item.product.price + item.selectedOptionals.reduce((sum, opt) => sum + opt.price, 0),
          notes: itemNotes,
          company_id: company?.id || null,
        };
      });

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      if (isFlorist && company?.id && !cart.some((c) => c.floristDestination)) {
        const { error: giftError } = await supabase.from('order_gift_details').insert({
          order_id: newOrder.id,
          company_id: company.id,
          is_gift: gift.isGift,
          recipient_name: gift.isGift ? gift.recipientName!.trim() : null,
          recipient_phone: gift.isGift ? normalizePhone(gift.recipientPhone) : null,
          allow_notify_recipient: gift.isGift ? !!gift.allowNotify : false,
          card_included: gift.isGift ? !!gift.cardIncluded : false,
          card_message: gift.isGift && gift.cardIncluded ? gift.cardMessage!.trim() : null,
          scheduled_date: gift.scheduledDate,
          scheduled_slot: gift.scheduledSlot,
        });
        if (giftError) console.error('[florist] gift details', giftError);
      }

      // Save/update customer data for future auto-fill
      if (customerPhone && company?.id) {
        const cleanPhone = customerPhone.replace(/\D/g, '');
        if (cleanPhone.length >= 10) {
          try {
            const cleanCpf = customerCpf.replace(/\D/g, '');
            const { data: upsertRes } = await supabase.functions.invoke('public-customer', {
              body: {
                action: 'upsert',
                company_id: company.id,
                phone: cleanPhone,
                name: customerName.trim().slice(0, 100),
                cpf: cleanCpf.length === 11 ? cleanCpf : null,
                birth_date: (() => {
                  const bd = customerBirthDate.replace(/\D/g, '');
                  if (bd.length === 8) return `${bd.slice(4,8)}-${bd.slice(2,4)}-${bd.slice(0,2)}`;
                  return null;
                })(),
                address: `${deliveryAddress}, ${deliveryNumber}${deliveryComplement ? ` - ${deliveryComplement}` : ''} - ${deliveryNeighborhood} | Ref: ${deliveryReference}`.slice(0, 500),
                city: deliveryCity || null,
                state: deliveryState || null,
              },
            });
            const upsertedCustomer = (upsertRes as any)?.customer_id
              ? { id: (upsertRes as any).customer_id as string }
              : null;

            const resolvedCustomerId = upsertedCustomer?.id ?? customerId;
            if (resolvedCustomerId && deliveryType !== 'pickup' && deliveryType !== '' && deliveryAddress.trim()) {
              await saveCustomerAddress(resolvedCustomerId, company.id, {
                label: addressLabel || null, address: deliveryAddress, number: deliveryNumber,
                complement: deliveryComplement, neighborhood: deliveryNeighborhood, reference: deliveryReference,
                city: deliveryCity, state: deliveryState,
              }, selectedAddressId);
            }
          } catch (customerError) {
            console.error('Error saving customer data:', customerError);
          }
        }
      }

      if (isFlorist && company?.id) {
        const savedDestinations = new Set<string>();
        for (const item of cart) {
          const d = item.floristDestination;
          if (!d || d.mode !== 'delivery' || d.forWhom !== 'gift' || !validCustomerPhone(d.recipientPhone ?? '')) continue;
          const phone = customerPhoneKey(d.recipientPhone ?? '');
          const key = `${phone}:${destinationKey(d)}`;
          if (savedDestinations.has(key)) continue;
          savedDestinations.add(key);
          try {
            const { data: found, error: lookupError } = await supabase.functions.invoke('public-customer', { body: { action: 'lookup', company_id: company.id, phone } });
            if (lookupError) throw lookupError;
            let recipientId = found?.customer?.id;
            if (!recipientId) {
              const { data: created, error: createError } = await supabase.functions.invoke('public-customer', { body: { action: 'upsert', company_id: company.id, phone, name: d.recipientName?.trim(), address: `${d.street}, ${d.number}${d.complement ? ` - ${d.complement}` : ''} - ${d.neighborhood} | Ref: ${d.reference}`, city: d.city || null, state: d.state || null } });
              if (createError) throw createError;
              recipientId = created?.customer_id;
            }
            if (recipientId) await saveCustomerAddress(recipientId, company.id, { label: d.addressLabel ?? null, address: d.street ?? '', number: d.number ?? '', complement: d.complement ?? '', neighborhood: d.neighborhood ?? '', reference: d.reference ?? '', city: d.city ?? '', state: d.state ?? '' }, d.savedAddressId);
          } catch (error) { console.error('Error saving recipient address:', error); }
        }
      }

      console.log('Order saved to database:', newOrder.id);

      // Notify store via WhatsApp AND send customer confirmation (fire-and-forget)
      // Both are handled server-side in notify-store-order (which has service role access)
      if (company?.id) {
        supabase.functions.invoke('notify-store-order', {
          body: { companyId: company.id, orderId: newOrder.id },
        }).catch(err => console.error('Store notification failed:', err));

        // Recibo e comanda são independentes: o recibo é obrigatório; a opção
        // controla somente a comanda de produção. Piloto isolado no Rei e Bon Appetit.
        const REI_DO_ACAI_ID = 'b2f97590-ff21-4951-95dc-e3e2b19d4ccb';
        const BON_APPETIT_ID = '32b71649-461d-4cb6-b26c-12390b090feb';
        // Império não quer a Comanda de Produção (autoPrintProductionTicket
        // fica desligado por escolha da loja), mas quer ALGO saindo sozinho:
        // entra no piloto do Recibo igual Rei do Açaí/Bon Appetit, independente
        // do toggle de comanda de produção.
        const IMPERIO_DO_ACAI_ID = '96e53bb2-2b71-4ed3-86cd-0f97858aca73';
        // Lancheria da I9: teste do recibo obrigatório antes de liberar para todas.
        const I9_RECEIPT_PILOT_ID = '8c9e7a0e-dbb6-49b9-8344-c23155a71164';
        // Recibo do pedido é padrão do ComandaTech: automático para todas as lojas.
        const isReceiptPilot = true;
        const shouldPrintProduction = settings.autoPrintProductionTicket && company.id !== REI_DO_ACAI_ID;
        if (shouldPrintProduction || isReceiptPilot) {
          try {
            // V2+: envia adicionais agrupados para qualquer loja com Layout V2/V3 ativo.
            // Antes isso ainda estava preso na I9, então Margen recebia lista plana.
            const I9_COMPANY_ID = '8c9e7a0e-dbb6-49b9-8344-c23155a71164';
            const sendGroupedOptionals =
              isFlorist || settings.printLayout === 'v2' || settings.printLayout === 'v3' || company?.id === I9_COMPANY_ID;
            const productionItems = cart.map((item) => {
              // Build a clean list of additional names (without prices, without group prefix)
              const additionalNames: string[] = [];
              const groupedOptionals: { groupName: string; items: string }[] = [];
              if (item.groupedOptionalNames && item.groupedOptionalNames.length > 0) {
                for (const entry of item.groupedOptionalNames) {
                  const hasColon = entry.includes(':');
                  const groupName = hasColon ? entry.split(':')[0].trim() : 'Adicionais';
                  const afterColon = hasColon ? entry.split(':').slice(1).join(':') : entry;
                  const items = afterColon
                    .split(',')
                    .map((s) => s.replace(/\s*R\$\s*[\d.,]+\s*$/i, '').trim())
                    .filter(Boolean);
                  additionalNames.push(...items);
                  // Para V3 I9 preservamos preços no items (igual ao OrderCard).
                  const itemsWithPrice = afterColon
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .join(', ');
                  if (items.length > 0) groupedOptionals.push({ groupName, items: itemsWithPrice });
                }
              } else if (item.selectedOptionals.length > 0) {
                additionalNames.push(...item.selectedOptionals.map((optional) => optional.name));
                if (sendGroupedOptionals) {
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
              if (item.notes) {
                notesParts.push(item.notes);
              }

              // Conditional product description (category opt-in via print_description)
              let description: string | undefined;
              if (item.product.description) {
                const cat = categories.find((c) => c.name === item.product.category);
                if (cat?.printDescription) {
                  description = item.product.description;
                }
              }

              return {
                productName: item.product.name,
                quantity: item.quantity,
                notes: notesParts.length > 0 ? notesParts.join(' | ') : undefined,
                description,
                groupedOptionals:
                  sendGroupedOptionals && groupedOptionals.length > 0 ? groupedOptionals : undefined,
                ...(isFlorist
                  ? { price: calculateItemTotal(item) / (item.quantity || 1), floristDestination: item.floristDestination ?? null }
                  : {}),
              };
            });

            const cartByProductionItem = new Map(productionItems.map((p, i) => [p as object, cart[i]]));
            const enqueueProduction = async () => {
            if (shouldPrintProduction) {
              try {
                // Layout Floricultura (base V2): uma comanda por local de entrega/retirada.
                const floristGroups = isFlorist && floristDestKeys.length > 0
                  ? floristDestKeys.map((k, gi) => ({
                      items: productionItems.filter((_, ci) => destinationKey(cart[ci].floristDestination) === k),
                      florist: {
                        destination: cart.find((c) => destinationKey(c.floristDestination) === k)!.floristDestination!,
                        index: gi + 1,
                        total: floristDestKeys.length,
                        buyerPhone: customerPhone || null,
                      },
                    }))
                  : [{ items: productionItems, florist: null }];
                if (floristGroups[0].florist) {
                  const rest = productionItems.filter((_, ci) => !cart[ci].floristDestination);
                  if (rest.length > 0) floristGroups.push({ items: rest, florist: null });
                }
                for (const grp of floristGroups) {
                // 2 impressoras: divide por estação (subcategoria → categoria).
                // Com 1 impressora ou destino floral, um único papel sem estação.
                const stationGroups = grp.florist
                  ? [{ station_id: null as string | null, items: grp.items }]
                  : await groupItemsByStation(
                      company.id,
                      grp.items,
                      (p) => cartByProductionItem.get(p)?.product.category,
                      (p) => (cartByProductionItem.get(p)?.product as any)?.subcategoryId,
                      true,
                    );
                for (const stationGroup of stationGroups) {
                const productionHtml = generateProductionTicketHTML({
                  florist: grp.florist,
                  tabNumber: newOrder.daily_number || 0,
                  customerName,
                  items: stationGroup.items,
                  createdAt: new Date(),
                  paperSize: settings.printerPaperSize,
                  referenceLabel: `PEDIDO ${(newOrder as any).short_code || '#' + (newOrder.daily_number || newOrder.order_code)}`,
                  layout: isFlorist ? 'v2' : settings.printLayout,
                  companyId: company.id,
                  orderType: grp.florist ? grp.florist.destination.mode : (deliveryType === 'pickup' ? 'pickup' : 'delivery'),
                  showReadyTime: true,
                  readyOffsetMinutes: computeReadyOffsetMinutes(settings.estimatedWaitTime, 30),
                  deliveryAddress: grp.florist ? null : (deliveryType !== 'pickup' && fullAddress ? fullAddress : null),
                  // Isolado: só Bon Appetit recebe pagamento/troco na comanda de
                  // produção (pedido do cliente). Nenhuma outra loja é afetada.
                  paymentNote:
                    company.id === BON_APPETIT_ID
                      ? [`Pagamento: ${paymentMethod}`, changeFor.trim() ? `Troco para: R$ ${changeFor.trim()}` : '']
                          .filter(Boolean)
                          .join(' | ')
                      : undefined,
                });
                const { error: productionError } = await supabase
                  .from('print_queue')
                  .insert({
                    company_id: company.id,
                    html_content: productionHtml,
                    label: `Produção Pedido #${newOrder.daily_number || newOrder.order_code}${grp.florist && grp.florist.total > 1 ? ` (destino ${grp.florist.index}/${grp.florist.total})` : ''}`,
                    job_type: 'production',
                    station_id: stationGroup.station_id,
                  } as any);
                if (productionError) throw productionError;
                }
                }
              } catch (productionError) {
                console.error('Erro ao enfileirar comanda de produção:', productionError);
                if (company.id === BON_APPETIT_ID) toast.error('Pedido criado, mas a comanda não foi enviada para impressão. Avise a loja.');
              }
            }
            };
            // Lancheria da I9 (teste): recibo primeiro, comanda depois. Demais lojas: ordem atual.
            const receiptFirst = true; // Padrão: recibo primeiro, comanda depois (se toggle ligado).
            if (!receiptFirst) await enqueueProduction();

            // Recibo obrigatório: piloto no Rei e Bon Appetit; preserva Amore Mio.
            if (isReceiptPilot) {
              try {
                const receiptItems = cart.map((item, idx) => ({
                  name: item.product.name,
                  quantity: item.quantity,
                  price: calculateItemTotal(item) / (item.quantity || 1),
                  notes: item.notes?.trim() || undefined,
                  groupedOptionals: productionItems[idx]?.groupedOptionals,
                  floristDestination: isFlorist ? item.floristDestination ?? null : undefined,
                }));
                const receiptNotes = [
                  `Pagamento: ${paymentMethod}`,
                  changeFor.trim() ? `Troco para: R$ ${changeFor.trim()}` : '',
                  deliveryFee > 0 ? `Taxa de entrega: R$ ${deliveryFee.toFixed(2)}` : '',
                  discountAmount > 0 ? `Desconto: R$ ${discountAmount.toFixed(2)}` : '',
                ].filter(Boolean).join(' | ');
                await printOnlyReceipt({
                  companyId: company.id,
                  publicMenu: true,
                  sourceOrderId: newOrder.id,
                  orderCode: (newOrder as any).order_code || '',
                  dailyNumber: newOrder.daily_number || 0,
                  shortCode: (newOrder as any).short_code || undefined,
                  customerName,
                  customerPhone: customerPhone
                    ? customerPhone.replace(/\D/g, '') || undefined
                    : undefined,
                  storeName: company.name,
                  orderOrigin: 'cardapio',
                  isFlorist,
                  deliveryFee,
                  items: receiptItems,
                  total: orderTotal,
                  notes: receiptNotes,
                  paperSize: settings.printerPaperSize,
                  printLayout: isFlorist ? 'v2' : settings.printLayout,
                  estimatedWaitTime: settings.estimatedWaitTime,
                  deliveryAddress: deliveryType !== 'pickup' && fullAddress ? fullAddress : null,
                });
              } catch (receiptErr) {
                console.error('Receipt print queue error:', receiptErr);
                toast.error('Pedido criado, mas o recibo não foi enviado para impressão.');
            }
            // Lancheria da I9: comanda de produção sai DEPOIS do recibo.
            if (receiptFirst) await enqueueProduction();
            }
          } catch (printErr) {
            console.error('Erro ao criar os papéis obrigatórios do pedido:', printErr);
          }
        }

      }

      // Send scheduled order confirmation is handled server-side in notify-store-order
    } catch (error) {
      console.error('Error saving order to database:', error);
      setIsSubmitting(false);
      toast.error('Erro ao salvar pedido. Tente novamente.');
      return;
    }

    // Build WhatsApp message matching thermal print format
    const storeName = settings.storeName || company?.name || 'Comanda Tech';
    let message = `═══════════════════\n`;
    message += `      *MEU PEDIDO*\n`;
    message += `   _${storeName}_\n`;
    message += `═══════════════════\n\n`;
    message += `*Cliente:* ${customerName}\n`;
    if (customerCpf) message += `*CPF:* ${formatCpf(customerCpf.replace(/\D/g, ''))}\n`;
    if (customerBirthDate) message += `*Data de Nascimento:* ${customerBirthDate}\n`;
    if (customerPhone) message += `*Telefone:* ${customerPhone}\n`;
    message += `*Tipo:* ${deliveryTypeLabel}\n`;
    if (giftLine) message += `${giftLine.replace(/ \| /g, '\n')}\n`;
    message += `*Pagamento:* ${paymentMethod}\n`;
    if (changeFor.trim()) {
      message += `*Troco para:* R$ ${changeFor.trim()}\n`;
    }
    const selectedPixMethod = activePaymentMethods.find(m => m.name === paymentMethod);
    if (selectedPixMethod?.pix_key) {
      message += `*Chave PIX:* ${selectedPixMethod.pix_key}\n`;
    }
    if (fullAddress) message += `*Endereço:* ${fullAddress}\n`;
    message += `\n───────────────────\n`;
    message += `*ITENS DO PEDIDO*\n`;
    message += `───────────────────\n`;

    cart.forEach((item) => {
      // Extract base product name (remove text in parentheses for "Adicionais" line)
      const productName = item.product.name;
      const match = productName.match(/^(.*?)\s*\((.+)\)$/);
      const baseName = match ? match[1].trim() : productName;
      const inlineOptionals = match ? match[2].trim() : null;
      
      message += `\n*${baseName.toUpperCase()}*`;
      message += `\nQuantidade: ${item.quantity}`;
      message += `\nR$ ${calculateItemTotal(item).toFixed(2)}`;
      
      // Show inline optionals from product name parentheses
      if (inlineOptionals) {
        message += `\n_Adicionais: ${inlineOptionals}_`;
      }
      
      // Show selected optionals
      if (item.selectedOptionals.length > 0) {
        message += `\n_Adicionais: ${item.selectedOptionals.map((o) => o.name).join(', ')}_`;
      }
      if (item.notes) {
        message += `\n_Obs: ${item.notes}_`;
      }
      message += `\n`;
    });

    message += `\n───────────────────\n`;
    message += `*Subtotal: R$ ${cartTotal.toFixed(2)}*\n`;
    if (discountAmount > 0 && appliedCoupon) {
      message += `*Cupom ${appliedCoupon.code}: -R$ ${discountAmount.toFixed(2)}*\n`;
    }
    if (deliveryFee > 0) {
      message += `*Taxa de entrega: R$ ${deliveryFee.toFixed(2)}*\n`;
    }
    message += `*TOTAL: R$ ${orderTotal.toFixed(2)}*\n`;
    message += `───────────────────`;

    const cleanPhone = phoneToUse.replace(/\D/g, '');
    const phoneWithCountry = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    const encodedMessage = encodeURIComponent(message);
    const generatedWhatsappUrl = `https://wa.me/${phoneWithCountry}?text=${encodedMessage}`;

    // Open WhatsApp first
    window.open(generatedWhatsappUrl, '_blank');

    // Save last order to localStorage (I9 only)
    if (true) {
      try {
        const orderData = {
          items: cart.map(item => ({
            productName: item.product.name,
            productId: item.product.id,
            quantity: item.quantity,
            optionalNames: item.selectedOptionals.map(o => o.name),
          })),
          total: orderTotal,
        };
        localStorage.setItem(lastOrderKey, JSON.stringify(orderData));
      } catch {}
    }

    // Limpa rascunho do carrinho persistido — pedido já foi enviado
    if (draftKey) {
      try { localStorage.removeItem(draftKey); } catch {}
    }

    // Clear cart and reset form
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerCpf('');
    setCustomerBirthDate('');
    setDeliveryAddress('');
    setDeliveryNumber('');
    setDeliveryComplement('');
    setDeliveryNeighborhood('');
    setDeliveryReference('');
    setDeliveryCity('');
    setDeliveryState('');
    setDeliveryType('');
    setSelectedNeighborhood('');
    setPaymentMethod('');
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError(null);
    setAutoCouponApplied(false);
    setChangeFor('');
    setIsCartOpen(false);
    setIsSubmitting(false);
    setFieldErrors(new Set());

    // Notify user
    toast.success('Pedido enviado com sucesso! Verifique o WhatsApp.');
  }

  // No longer needed - order flow returns to menu automatically

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Carregando {terminology.menuLower}...</p>
      </div>
    );
  }

  if (companyNotFound) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="py-8 text-center space-y-4">
            <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
              <span className="text-3xl">🔍</span>
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold">Empresa não encontrada</h2>
              <p className="text-muted-foreground">
                O {terminology.menuLower} que você está procurando não existe ou está inativo.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // orderSent is no longer used - kept for potential future use

  const isV2 = settings.menuLayout === 'v2';

  const adminBanner = isAdmin ? (
    <div className="bg-gray-900 border-b border-gray-700 px-4 py-3">
      <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
        <p className="text-sm text-white truncate">
          <strong>🔗 Link do {terminology.menuLower}:</strong>{' '}
          <a href={menuLink} target="_blank" rel="noopener noreferrer" className="text-blue-300 underline">
            {menuLink}
          </a>
        </p>
        <Button variant="destructive" size="sm" onClick={copyMenuLink} className="flex-shrink-0">
          <Copy className="h-4 w-4 mr-2" />
          Copiar link
        </Button>
      </div>
    </div>
  ) : null;

  return (
    <>
    {adminBanner}
    {isV2 ? (
      <MenuV2
        company={company}
        settings={settings}
        activeProducts={activeProducts}
        newProducts={newProducts}
        allOrderedCategories={allOrderedCategories}
        categoryEmojiMap={categoryEmojiMap}
        categoryImageMap={categoryImageMap}
        categoryIdMap={categoryIdMap}
        subcategories={subcategories}
        cartItemsCount={cartItemsCount}
        cartTotal={cartTotal}
        isOpen={isOpen}
        formattedHours={formattedHours}
        schedulingEnabled={schedulingEnabled}
        enableDelivery={settings.enableDelivery}
        enablePickup={settings.enablePickup}
        onProductSelect={handleProductSelect}
        onCartOpen={() => setIsCartOpen(true)}
        onNavigateBack={() => navigate(-1)}
        buttonColorStyle={buttonColorStyle}
        publicCoupons={publicCoupons}
        menuLabel={terminology.menu}
      />
    ) : (
    <div className="min-h-screen bg-background pb-24" style={buttonColorStyle}>
      {/* Closed Store Banner */}
      {!isOpen && (
        <div className="bg-destructive/10 border-b border-destructive/20">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-sm">Estabelecimento fechado</p>
                <p className="text-xs opacity-80">
                  {formattedHours === 'Fechado hoje' 
                    ? 'Não abrimos hoje' 
                    : `Horário de hoje: ${formattedHours}`}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Fixed Header Container - Banner scrolls away, but name/search/categories stay */}
      <div className={cn("sticky z-20", isOpen ? "top-0" : "top-0")}>
        {/* Store Name + Cart + Search + Categories - Always visible */}
        <div className="bg-card border-b border-border shadow-sm">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              {/* Left side: Back button + Store name */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 flex-shrink-0"
                    onClick={() => navigate(-1)}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m15 18-6-6 6-6"/>
                    </svg>
                  </Button>
                  <h1 className="text-lg font-bold text-foreground truncate">
                    {settings.storeName || company?.name || terminology.menu}
                  </h1>
                  <div className="flex flex-col items-start gap-0.5 flex-shrink-0">
                    <span className={cn(
                      "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold",
                      isOpen
                        ? "bg-green-500/20 text-green-600 border border-green-500/40"
                        : "bg-red-500/20 text-red-600 border border-red-500/40"
                    )}>
                      {isOpen ? 'Aberto' : 'Fechado'}
                    </span>
                    {!isOpen && schedulingEnabled && (
                      <span className="text-[10px] text-muted-foreground leading-tight">Agende seu pedido</span>
                    )}
                  </div>
                </div>
                {settings.estimatedWaitTime && (
                  <div className="flex items-center gap-1 ml-10 mt-1">
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium bg-green-500/20 text-green-600 border border-green-500/40">
                      <Clock className="h-3 w-3" />
                      {settings.estimatedWaitTime}
                    </span>
                  </div>
                )}
              </div>
              
              {/* Right side: Cart button */}
              <Button
                variant="outline"
                size="sm"
                className="relative flex-shrink-0"
                onClick={() => setIsCartOpen(true)}
              >
                <ShoppingCart className="h-4 w-4" />
                {cartItemsCount > 0 && (
                  <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
                    {cartItemsCount}
                  </Badge>
                )}
              </Button>
            </div>
            
            {/* Category Pills - horizontally scrollable */}
            <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide" style={{ WebkitOverflowScrolling: 'touch' }}>
              <Button
                variant={!selectedCategory ? 'default' : 'outline'}
                size="sm"
                className="rounded-full whitespace-nowrap h-7 px-3 text-xs flex-shrink-0"
                onClick={() => setSelectedCategory(null)}
              >
                Todos
              </Button>
              {allOrderedCategories.map((category) => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? 'default' : 'outline'}
                  size="sm"
                  className="rounded-full whitespace-nowrap h-7 px-3 text-xs flex-shrink-0"
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </Button>
              ))}
            </div>
            
            {/* Search Bar */}
            <div className="mt-2 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar produtos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-9"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Reorder Banner - I9 only */}
      {validReorder && (
        <div className="container mx-auto px-4 pt-3">
          <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                Seu último pedido: {validReorder.items.map(i => i.productName).join(', ')}
              </p>
              <p className="text-xs text-muted-foreground">Pedir novamente?</p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={dismissReorder}>
                Dispensar
              </Button>
              <Button size="sm" className="h-8 text-xs" onClick={handleReorder}>
                Pedir Novamente
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Featured Section Slideshow */}
      {newProducts.length > 0 && (
        <NovidadesSlideshow products={newProducts} onProductSelect={setSelectedProduct} sectionTitle={settings.featuredSectionName} />
      )}

      {settings.bannerUrl && (
        <div className="w-full relative overflow-hidden">
          {/* Blurred background fill */}
          <img
            src={settings.bannerUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-60"
          />
          {/* Crisp centered banner */}
          <img 
            src={settings.bannerUrl} 
            alt="Banner" 
            className="relative w-full max-h-56 sm:max-h-64 object-contain mx-auto"
          />
        </div>
      )}

      {/* Products Grid */}
      <main className="container mx-auto px-4 py-6 space-y-8">
        {groupedProducts.map(([category, categoryProducts]) => (
          <section key={category}>
            <h2 className="text-lg font-bold mb-4 text-white">
              <span className="bg-destructive px-3 py-1 rounded-md">{category}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categoryProducts.map((product) => (
                <Card
                  key={product.id}
                  className="cursor-pointer hover:border-primary hover:shadow-md transition-all overflow-hidden"
                  onClick={() => handleProductSelect(product)}
                >
                  <CardContent className="p-0">
                    <div className="flex h-full">
                      {product.imageUrl ? (
                        <div className="w-28 min-h-[7rem] flex-shrink-0 overflow-hidden">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            loading={floatingPhoto ? "eager" : "lazy"}
                            className={cn("w-full h-full object-cover", floatingPhoto && "kenburns-animate")}
                            style={floatingPhoto ? { animationDelay: '-999s' } : undefined}
                          />
                        </div>
                      ) : (
                        <div className="w-28 min-h-[7rem] flex-shrink-0 bg-muted flex items-center justify-center">
                          <span className="text-3xl">🍽️</span>
                        </div>
                      )}
                      <div className="flex-1 p-3 flex flex-col justify-between">
                        <div>
                          <h3 className="font-semibold text-foreground">{product.name}</h3>
                          {product.description && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {product.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <p className="text-green-600 font-bold">
                            R$ {formatPrice(product.price)}
                          </p>
                          <Button size="sm" className="h-8 px-3">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ))}

        {filteredProducts.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">
                {searchQuery ? 'Nenhum produto encontrado' : 'Nenhum produto disponível'}
              </p>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Floating cart button - V1 */}
      {cart.length > 0 && !isCartOpen && (
        <div className="fixed bottom-4 left-4 right-4 z-30">
          <Button
            className="w-full py-6 shadow-lg"
            size="lg"
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingCart className="h-5 w-5 mr-2" />
            Ver carrinho ({cartItemsCount} itens) - R$ {formatPrice(cartTotal)}
          </Button>
        </div>
      )}
    </div>
    )}

      {/* Product Detail Dialog */}
      <Dialog open={!!selectedProduct} onOpenChange={(open) => { if (!open) { setSelectedProduct(null); setSelectedOptionals([]); setSelectedGroupItems({}); setItemNotes(''); setComboFlow(null); setItemDestination({}); } }}>
        <DialogContent style={buttonColorStyle} className="h-[96dvh] sm:h-[85dvh] w-[calc(100vw-8px)] sm:w-full rounded-xl flex flex-col p-0 gap-0 overflow-hidden" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader className="px-6 pt-6 pb-3 border-b flex-shrink-0">
            {comboFlow && (
              <Badge variant="secondary" className="self-start mb-1">
                {comboFlow.combo.name} · Etapa {comboFlow.index + 1} de {comboFlow.steps.length}
              </Badge>
            )}
            <DialogTitle className="pr-6">
              {comboFlow ? comboFlow.steps[comboFlow.index].label : selectedProduct?.name}
            </DialogTitle>
            {/* Progress bar for mandatory groups - I9 only */}
            {selectedProduct && mandatoryGroups.length > 0 && (
              <div className="mt-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {completedMandatory.length} de {mandatoryGroups.length} etapa{mandatoryGroups.length > 1 ? 's' : ''} concluída{completedMandatory.length > 1 ? 's' : ''}
                  </span>
                  {allMandatoryComplete && (
                    <CheckCircle className="h-4 w-4 text-primary" />
                  )}
                </div>
                <Progress value={mandatoryProgress} className="h-2" />
              </div>
            )}
          </DialogHeader>
          <div className={(useOptionalsWizard && selectedProduct && (selectedProductGroups.length > 0 || (selectedProduct.optionals && selectedProduct.optionals.filter(o => o.active).length > 0))) ? "flex-1 min-h-0 flex flex-col overflow-hidden" : "flex-1 overflow-y-auto"}>
            {selectedProduct && (
              <>
                {selectedProduct.imageUrl && (
                  <div className="w-full h-48 overflow-hidden flex-shrink-0">
                    <img
                      key={selectedProduct.id}
                      src={selectedProduct.imageUrl}
                      alt={selectedProduct.name}
                      className={cn("w-full object-cover", floatingPhoto && "kenburns-animate-modal")}
                      loading="eager"
                    />
                  </div>
                )}
                <div className={(useOptionalsWizard && (selectedProductGroups.length > 0 || (selectedProduct.optionals && selectedProduct.optionals.filter(o => o.active).length > 0))) ? "px-6 py-4 flex-1 min-h-0 flex flex-col" : "px-6 py-4"}>
                  {useOptionalsWizard && (selectedProductGroups.length > 0 || (selectedProduct.optionals && selectedProduct.optionals.filter(o => o.active).length > 0)) ? (
                    <LateralOptionalsWizard
                      key={comboFlow ? `combo-step-${comboFlow.index}` : `prod-${selectedProduct.id}`}
                      product={selectedProduct}
                      groups={selectedProductGroups}
                      oldStyleOptionals={selectedProduct.optionals?.filter(o => o.active) || []}
                      selectedOptionals={selectedOptionals}
                      selectedGroupItems={selectedGroupItems}
                      itemNotes={itemNotes}
                      onToggleOptional={toggleOptional}
                      onToggleGroupItem={toggleGroupItem}
                      onChangeGroupItemQty={isMenuI9 ? changeGroupItemQtyMenu : undefined}
                      onNotesChange={setItemNotes}
                      onAddToCart={addToCart}
                      isI9={isMenuI9}
                      hideBasePrice={!!comboFlow}
                      comboMode={comboFlow ? (comboFlow.index + 1 < comboFlow.steps.length ? 'middle' : 'last') : null}
                      comboAccumulatedExtras={comboFlow?.extrasPrice ?? 0}
                    />
                  ) : (
                    <div className="space-y-4">
                      {selectedProduct.description && (
                        <p className="text-sm text-muted-foreground">{selectedProduct.description}</p>
                      )}
                      <p className="text-2xl font-bold text-green-600">
                        R$ {formatPrice(selectedProduct.price)}
                      </p>

                      {selectedProduct.optionals && selectedProduct.optionals.length > 0 && (
                        <div className="space-y-3">
                          <Label className="text-base font-semibold">Adicionais</Label>
                          {selectedProduct.optionals
                            .filter((o) => o.active)
                            .map((optional) => (
                              <div
                                key={optional.id}
                                className={cn(
                                  "flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors",
                                  selectedOptionals.some((o) => o.id === optional.id) 
                                    ? "border-primary bg-primary/5" 
                                    : "hover:border-primary/50"
                                )}
                                onClick={() => toggleOptional(optional)}
                              >
                                <div className="flex items-center gap-3">
                                  <Checkbox
                                    checked={selectedOptionals.some((o) => o.id === optional.id)}
                                    onCheckedChange={() => toggleOptional(optional)}
                                  />
                                  <span className="font-medium">{optional.name}</span>
                                </div>
                                {optional.price > 0 && (
                                  <span className="text-green-600 font-semibold">
                                    +R$ {formatPrice(optional.price)}
                                  </span>
                                )}
                              </div>
                            ))}
                        </div>
                      )}

                      {/* Optional Groups (associated by category or product) */}
                      {selectedProductGroups.length > 0 && (
                        <div className="space-y-4">
                          {selectedProductGroups.map(group => (
                            <div key={group.id} className="space-y-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Label className="text-base font-semibold">{group.name}</Label>
                                <Badge variant="outline" className="text-xs">
                                  {group.minSelect > 0 ? `mín ${group.minSelect} / ` : ''}
                                  máx {group.maxSelect > 0 ? group.maxSelect : 1}
                                </Badge>
                                {group.minSelect > 0 && (
                                  <Badge variant="destructive" className="text-xs">Obrigatório</Badge>
                                )}
                              </div>

                              {group.layout === 'horizontal' ? (
                                <div className="grid grid-cols-3 gap-2">
                                  {group.items.filter(i => i.active).map(item => {
                                    const itemQty = selectedGroupItems[group.id]?.get(item.id) || 0;
                                    const isSelected = itemQty > 0;
                                    return (
                                      <button
                                        key={item.id}
                                        type="button"
                                        className={cn(
                                          "relative rounded-xl border-2 overflow-hidden transition-all text-left",
                                          isSelected
                                            ? "border-primary ring-2 ring-primary/30 shadow-md"
                                            : "border-border hover:border-primary/50"
                                        )}
                                        onClick={() => toggleGroupItem(group.id, item.id, group.maxSelect)}
                                      >
                                        {item.imageUrl ? (
                                          <div className="w-full aspect-square overflow-hidden">
                                            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                                          </div>
                                        ) : (
                                          <div className="w-full aspect-square bg-muted flex items-center justify-center">
                                            <span className="text-3xl">🍽️</span>
                                          </div>
                                        )}
                                        <div className="p-1.5 space-y-0.5">
                                          <p className={cn(
                                            "text-[11px] font-semibold line-clamp-2 leading-tight text-center",
                                            isSelected ? "text-primary" : "text-foreground"
                                          )}>
                                            {item.name}
                                          </p>
                                          {item.price > 0 && (
                                            <p className="text-[10px] text-green-600 font-medium text-center">
                                              +R$ {formatPrice(item.price)}
                                            </p>
                                          )}
                                        </div>
                                        {isSelected && (
                                          <div className="absolute top-1 right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                                            <svg className="w-3 h-3 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                            </svg>
                                          </div>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : (
                                group.items.filter(i => i.active).map(item => {
                                  const itemQty = selectedGroupItems[group.id]?.get(item.id) || 0;
                                  const isSelected = itemQty > 0;
                                  return (
                                    <div
                                      key={item.id}
                                      className={cn(
                                        "flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors",
                                        isSelected ? "border-primary bg-primary/5" : "hover:border-primary/50"
                                      )}
                                      onClick={() => toggleGroupItem(group.id, item.id, group.maxSelect)}
                                    >
                                      <div className="flex items-center gap-3">
                                        <Checkbox
                                          checked={isSelected}
                                          onClick={(e) => e.stopPropagation()}
                                          onCheckedChange={() => toggleGroupItem(group.id, item.id, group.maxSelect)}
                                        />
                                        {item.imageUrl && (
                                          <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded object-cover flex-shrink-0" />
                                        )}
                                        <span className="font-medium">{item.name}</span>
                                      </div>
                                      {item.price > 0 && (
                                        <span className="text-green-600 font-semibold">
                                          +R$ {formatPrice(item.price)}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {isFlorist && !comboFlow && (
                        <FloristItemDestination
                          companyId={company?.id ?? null}
                          buyerPhone={customerPhone}
                          value={itemDestination}
                          onChange={setItemDestination}
                          today={todaySP()}
                          neighborhoods={floristNeighborhoods}
                          neighborhoodNames={addressNeighborhoodNames}
                          pickupEnabled={settings.enablePickup !== false}
                          slots={itemSlots}
                          noSlotsMessage={noSlotsMessage}
                          pickupNotice={pickupNotice(sameDay)}
                        />
                      )}
                      <div>
                        <Label>Observações (opcional)</Label>
                        <Input
                          value={itemNotes}
                          onChange={(e) => setItemNotes(e.target.value)}
                          placeholder={isFlorist ? 'Ex: Tom de flor preferido, detalhes da embalagem...' : 'Ex: Sem cebola, bem passado...'}
                          className="mt-2"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          {/* Fixed bottom button - only for non-wizard flow */}
          {selectedProduct && !(useOptionalsWizard && (selectedProductGroups.length > 0 || (selectedProduct.optionals && selectedProduct.optionals.filter(o => o.active).length > 0))) && (
            <div className="px-6 py-4 border-t flex-shrink-0 bg-background">
              <Button onClick={() => addToCart(1)} className="w-full" size="lg" disabled={!allMandatoryComplete || itemDestinationErrors.length > 0}>
                <Plus className="h-4 w-4 mr-2" />
                {comboFlow
                  ? (comboFlow.index + 1 < comboFlow.steps.length ? 'Próximo item do combo' : 'Adicionar combo ao carrinho')
                  : 'Adicionar ao carrinho'}
              </Button>
              {itemDestinationErrors.length > 0 && allMandatoryComplete && (
                <p className="mt-2 text-center text-xs text-muted-foreground">{itemDestinationErrors[0]}</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Floricultura: popup de primeira compra */}
      <Dialog open={showNewCustomerPopup} onOpenChange={setShowNewCustomerPopup}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>👋 Primeira compra por aqui? Seja bem-vindo(a)!</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Informe todos os seus dados completos somente na primeira compra, nas demais compras é só digitar seu número de telefone que os seus dados carregam automaticamente.
          </p>
          <Button className="w-full" size="lg" onClick={() => { setShowNewCustomerPopup(false); setTimeout(() => customerNameRef.current?.focus(), 150); }}>
            Prosseguir com o cadastro
          </Button>
        </DialogContent>
      </Dialog>

      {/* Added to Cart Confirmation Dialog */}
      <AddedToCartDialog
        open={showAddedToCart}
        onClose={() => setShowAddedToCart(false)}
        onContinueShopping={() => setShowAddedToCart(false)}
        onGoToCart={() => {
          setShowAddedToCart(false);
          setIsCartOpen(true);
        }}
        lastAddedItem={lastAddedItem}
        cartItems={cart}
        cartItemsCount={cartItemsCount}
        cartTotal={cartTotal}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeFromCart}
        buttonColorStyle={buttonColorStyle}
      />

      {/* Cart Dialog */}
      <Dialog open={isCartOpen} onOpenChange={setIsCartOpen}>
        <DialogContent style={buttonColorStyle} className="max-h-[96dvh] sm:max-h-[85dvh] flex flex-col p-0 gap-0 overflow-hidden" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader className="px-6 pt-6 pb-3 border-b flex-shrink-0">
            <DialogTitle>Seu Pedido</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {cart.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Carrinho vazio</p>
            ) : (
              <>
                {cart.map((item, index) => (
                  <div key={index} className="border rounded-lg p-3">
                    <div className="flex items-start gap-3">
                      {item.product.imageUrl && (
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          className="w-16 h-16 rounded-md object-cover flex-shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <p className="font-medium line-clamp-2">{item.product.name}</p>
                          <p className="font-semibold flex-shrink-0 ml-2">R$ {formatPrice(calculateItemTotal(item))}</p>
                        </div>
                        {item.product.isCombo && item.groupedOptionalNames && item.groupedOptionalNames.length > 0 && (
                          <div className="mt-1 space-y-0.5">
                            {item.groupedOptionalNames.map((line, i) => (
                              <p
                                key={i}
                                className={cn(
                                  'text-xs whitespace-pre-wrap',
                                  line.trim().startsWith('•')
                                    ? 'font-medium text-foreground mt-1'
                                    : 'text-muted-foreground pl-3'
                                )}
                              >
                                {line}
                              </p>
                            ))}
                          </div>
                        )}
                        {item.selectedOptionals.length > 0 && !item.product.isCombo && (
                          <div className="mt-1 space-y-0.5">
                            {item.selectedOptionals.map((o) => (
                              <p key={o.id} className="text-xs text-muted-foreground flex justify-between pr-2">
                                <span>+ {o.name}</span>
                                <span className="text-foreground/70">
                                  {o.price > 0 ? `R$ ${o.price.toFixed(2)}` : 'Grátis'}
                                </span>
                              </p>
                            ))}
                          </div>
                        )}
                        {item.notes && (
                          <p className="text-xs text-muted-foreground mt-1">Obs: {item.notes}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(index, -1)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center font-medium">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(index, 1)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => removeFromCart(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}

                <div className="border-t pt-4 space-y-3">
                  <div>
                    <Label className="font-bold">Telefone *</Label>
                    <Input
                      value={customerPhone}
                      onChange={(e) => { handleCustomerPhoneChange(e.target.value); setFieldErrors(prev => { const n = new Set(prev); n.delete('customerPhone'); return n; }); }}
                      placeholder="(00) 00000-0000"
                      className={cn('border-primary', fieldErrors.has('customerPhone') && 'border-destructive')}
                    />
                    {fieldErrors.has('customerPhone') && (
                      <p className="text-xs text-destructive mt-1">Confira o telefone: DDD + número com 9 dígitos, ex. (54) 99999-9999</p>
                    )}
                  </div>
                  <div>
                    <Label className="font-bold">Nome Completo *</Label>
                    <Input
                      ref={customerNameRef}
                      value={customerName}
                      onChange={(e) => { setCustomerName(e.target.value); setFieldErrors(prev => { const n = new Set(prev); n.delete('customerName'); return n; }); }}
                      placeholder="Nome e sobrenome"
                      className={cn('border-primary', fieldErrors.has('customerName') && 'border-destructive')}
                    />
                    {fieldErrors.has('customerName') && (
                      <p className="text-xs text-destructive mt-1">Por favor, informe o nome e sobrenome</p>
                    )}
                  </div>
                  <div>
                    <Label className="font-bold">CPF *</Label>
                    <Input
                      value={customerCpf}
                      onChange={(e) => { handleCpfChange(e.target.value); setFieldErrors(prev => { const n = new Set(prev); n.delete('customerCpf'); return n; }); }}
                      placeholder="000.000.000-00"
                      maxLength={14}
                      inputMode="numeric"
                      className={cn('border-primary', fieldErrors.has('customerCpf') && 'border-destructive')}
                    />
                  </div>
                  <div>
                    <Label className="font-bold">Data de Nascimento *</Label>
                    <Input
                      value={customerBirthDate}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 8);
                        let formatted = digits;
                        if (digits.length > 4) formatted = `${digits.slice(0,2)}/${digits.slice(2,4)}/${digits.slice(4)}`;
                        else if (digits.length > 2) formatted = `${digits.slice(0,2)}/${digits.slice(2)}`;
                        setCustomerBirthDate(formatted);
                        setFieldErrors(prev => { const n = new Set(prev); n.delete('customerBirthDate'); return n; });
                      }}
                      placeholder="DD/MM/AAAA"
                      maxLength={10}
                      inputMode="numeric"
                      className={cn('border-primary', fieldErrors.has('customerBirthDate') && 'border-destructive')}
                    />
                  </div>
                  <CustomerAddressPicker
                    key={`${company?.id}:${customerId}:${customerPhoneKey(customerPhone)}`}
                    addresses={customerAddresses} selectedId={selectedAddressId}
                    onSelect={applyCustomerAddress}
                    onNew={() => { clearDeliveryAddress(); setNewAddressMode(true); }}
                    onDelete={async id => { await removeCustomerAddress(id); if (selectedAddressId === id) { clearDeliveryAddress(); setNewAddressMode(true); } }}
                    onSetDefault={setCustomerAddressDefault}
                    onUpdate={updateCustomerAddress}
                    neighborhoodNames={addressNeighborhoodNames}
                  />
                  <AddressCepInput key={`cep:${customerPhoneKey(customerPhone)}:${selectedAddressId}:${newAddressMode}`} neighborhoodNames={addressNeighborhoodNames} onFound={a => { if (a.address) setDeliveryAddress(a.address); changeAddressNeighborhood(a.neighborhood); }} />
                  <AddressLabelInput value={addressLabel} onChange={setAddressLabel} />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_92px] sm:items-end">
                    <div className="min-w-0">
                      <Label className="block leading-snug whitespace-normal break-words font-bold">Logradouro (rua, avenida, travessa) *</Label>
                      <Input
                        value={deliveryAddress}
                        onChange={(e) => { setDeliveryAddress(e.target.value); setFieldErrors(prev => { const n = new Set(prev); n.delete('deliveryAddress'); return n; }); }}
                        placeholder="Ex: Rua das Flores"
                        className={cn('border-primary', fieldErrors.has('deliveryAddress') && 'border-destructive')}
                      />
                    </div>
                    <div className="min-w-0">
                      <Label className="block leading-snug whitespace-nowrap font-bold">Número *</Label>
                      <Input
                        value={deliveryNumber}
                        onChange={(e) => { setDeliveryNumber(e.target.value); setFieldErrors(prev => { const n = new Set(prev); n.delete('deliveryNumber'); return n; }); }}
                        placeholder="123"
                        inputMode="numeric"
                        className={cn('border-primary', fieldErrors.has('deliveryNumber') && 'border-destructive')}
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="font-bold">Complemento</Label>
                    <Input
                      value={deliveryComplement}
                      onChange={(e) => setDeliveryComplement(e.target.value)}
                      placeholder="Apto 01, Sala 02..."
                      className="border-primary"
                    />
                  </div>
                  <div>
                    <Label className="font-bold">Bairro *</Label>
                    <AddressNeighborhoodInput
                      value={deliveryNeighborhood}
                      onChange={changeAddressNeighborhood}
                      names={addressNeighborhoodNames}
                      className={cn('border-primary', fieldErrors.has('deliveryNeighborhood') && 'border-destructive')}
                    />
                  </div>
                  <div>
                    <Label className="font-bold">Ponto de referência *</Label>
                    <Textarea
                      value={deliveryReference}
                      onChange={(e) => { setDeliveryReference(e.target.value); setFieldErrors(prev => { const n = new Set(prev); n.delete('deliveryReference'); return n; }); }}
                      placeholder="Próximo ao mercado, em frente à escola..."
                      rows={2}
                      className={cn('min-h-[56px] resize-none break-words text-base md:text-sm border-primary', fieldErrors.has('deliveryReference') && 'border-destructive')}
                    />
                  </div>
                  {isFlorist && floristDeliveryCount > 0 && (
                    <p className="text-sm text-muted-foreground">
                      🚚 {floristDeliveryCount} {floristDeliveryCount === 1 ? 'endereço de entrega' : 'endereços de entrega'} neste pedido. A data, o turno e o endereço de cada produto já foram informados.
                    </p>
                  )}
                  {!isFlorist && (
                  <div>
                    <Label className="font-bold">Tipo de entrega *</Label>
                    {settings.deliveryMode === 'neighborhood' && getActiveNeighborhoods().length > 0 ? (
                      /* Neighborhood mode */
                      <RadioGroup value={deliveryType} onValueChange={(value) => { setDeliveryType(value as 'pickup' | 'neighborhood'); if (value === 'pickup') setSelectedNeighborhood(''); }} className="mt-2 space-y-2">
                        {settings.enablePickup && (
                        <>
                        <div className={cn(
                          "flex items-center justify-between p-2 rounded-lg transition-all duration-200 ease-in-out",
                          deliveryType === 'pickup' ? "bg-primary/15 border-2 border-primary" : "bg-background border border-border"
                        )}>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="pickup" id="pickup-nb" />
                            <Label htmlFor="pickup-nb" className="cursor-pointer">Retirada no local</Label>
                          </div>
                          <span className="text-sm text-muted-foreground">Grátis</span>
                        </div>
                        {deliveryType === 'pickup' && company?.address && (
                           <div className="p-3 bg-muted/50 rounded-lg border border-dashed border-primary">
                            <p className="text-sm font-bold text-foreground">📍 Endereço para retirada:</p>
                            <p className="text-sm text-muted-foreground mt-1">{company.address}</p>
                          </div>
                        )}
                        </>
                        )}
                        {settings.enableDelivery && (
                        <div className={cn(
                          "p-2 rounded-lg space-y-2 transition-all duration-200 ease-in-out",
                          deliveryType === 'neighborhood' ? "bg-primary/15 border-2 border-primary" : "bg-background border border-border"
                        )}>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="neighborhood" id="neighborhood" />
                            <Label htmlFor="neighborhood" className="cursor-pointer">Entrega por bairro</Label>
                          </div>
                          {deliveryType === 'neighborhood' && (
                            <Select value={selectedNeighborhood} onValueChange={id => { setSelectedNeighborhood(id); const match = getActiveNeighborhoods().find(n => n.id === id); if (match) setDeliveryNeighborhood(match.neighborhoodName); }}>
                              <SelectTrigger className="mt-2 border-primary focus:ring-primary">
                                <SelectValue placeholder="Selecione o bairro" />
                              </SelectTrigger>
                              <SelectContent>
                                {getActiveNeighborhoods().map((n) => (
                                  <SelectItem key={n.id} value={n.id} className="data-[state=checked]:bg-primary/15 data-[state=checked]:text-primary">
                                    {n.neighborhoodName} - R$ {formatPrice(n.deliveryFee)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                        )}
                      </RadioGroup>
                    ) : (
                      /* Simple mode - City/Interior */
                      <RadioGroup 
                        value={deliveryType} 
                        onValueChange={(value) => setDeliveryType(value as 'pickup' | 'city' | 'interior')} 
                        className="mt-2"
                      >
                        {settings.enablePickup && (
                        <>
                        <div className={cn(
                          "flex items-center justify-between p-2 rounded-lg transition-all duration-200 ease-in-out",
                          deliveryType === 'pickup' ? "bg-primary/15 border-2 border-primary" : "bg-background border border-border"
                        )}>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="pickup" id="pickup" />
                            <Label htmlFor="pickup" className="cursor-pointer">Retirada no local</Label>
                          </div>
                          <span className="text-sm text-muted-foreground">Grátis</span>
                        </div>
                        {deliveryType === 'pickup' && company?.address && (
                          <div className="p-3 bg-muted/50 rounded-lg border border-dashed border-primary">
                            <p className="text-sm font-bold text-foreground">📍 Endereço para retirada:</p>
                            <p className="text-sm text-muted-foreground mt-1">{company.address}</p>
                          </div>
                        )}
                        </>
                        )}
                        {settings.enableDelivery && (
                        <>
                        {(() => {
                          const cityOn = settings.deliveryFeeCityEnabled !== false;
                          const interiorOn = settings.deliveryFeeInteriorEnabled !== false;
                          const onlyOne = (cityOn && !interiorOn) || (!cityOn && interiorOn);
                          return (<>
                        {cityOn && (
                        <div className={cn(
                          "flex items-center justify-between p-2 rounded-lg transition-all duration-200 ease-in-out",
                          deliveryType === 'city' ? "bg-primary/15 border-2 border-primary" : "bg-background border border-border"
                        )}>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="city" id="city" />
                            <Label htmlFor="city" className="cursor-pointer">{onlyOne ? 'Entrega' : 'Entrega Cidade'}</Label>
                          </div>
                          <span className="text-sm font-medium text-green-600">
                            {settings.deliveryFeeCity > 0 ? `R$ ${settings.deliveryFeeCity.toFixed(2)}` : 'Grátis'}
                          </span>
                        </div>
                        )}
                        {interiorOn && (
                        <div className={cn(
                          "flex items-center justify-between p-2 rounded-lg transition-all duration-200 ease-in-out",
                          deliveryType === 'interior' ? "bg-primary/15 border-2 border-primary" : "bg-background border border-border"
                        )}>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="interior" id="interior" />
                            <Label htmlFor="interior" className="cursor-pointer">{onlyOne ? 'Entrega' : 'Entrega Interior'}</Label>
                          </div>
                          <span className="text-sm font-medium text-green-600">
                            {settings.deliveryFeeInterior > 0 ? `R$ ${settings.deliveryFeeInterior.toFixed(2)}` : 'Grátis'}
                          </span>
                        </div>
                        )}
                          </>);
                        })()}
                        </>
                        )}
                      </RadioGroup>
                    )}
                  </div>
                  )}
                  <div>
                    <Label className="font-bold">Forma de pagamento *</Label>
                    <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="mt-2">
                      {(() => {
                        const list = !isI9PaymentSplit
                          ? activePaymentMethods
                          : activePaymentMethods.filter((m: any) => {
                              if (deliveryType === 'pickup') return m.show_for_pickup !== false;
                              if (deliveryType) return m.show_for_delivery !== false;
                              return true;
                            });
                        return list.length > 0 ? (
                          list.map((method) => (
                          <div key={method.id} className="flex items-center space-x-2">
                            <RadioGroupItem value={method.name} id={`payment-${method.id}`} />
                            <Label htmlFor={`payment-${method.id}`} className="cursor-pointer">{method.name}</Label>
                          </div>
                        ))
                      ) : (
                        <>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="Pix" id="pix" />
                            <Label htmlFor="pix" className="cursor-pointer">Pix</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="Dinheiro" id="dinheiro" />
                            <Label htmlFor="dinheiro" className="cursor-pointer">Dinheiro</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="Cartão" id="cartao" />
                            <Label htmlFor="cartao" className="cursor-pointer">Cartão</Label>
                          </div>
                        </>
                        );
                      })()}
                    </RadioGroup>
                    {/* Show change field when Dinheiro is selected */}
                    {paymentMethod.toLowerCase() === 'dinheiro' && (
                      <div className="mt-3 p-3 bg-primary rounded-lg">
                        <Label htmlFor="changeFor" className="text-sm font-bold text-primary-foreground">💵 Troco para quanto?</Label>
                        <Input
                          id="changeFor"
                          placeholder="Ex: 50,00 (deixe vazio se não precisa de troco)"
                          value={changeFor}
                          onChange={(e) => setChangeFor(e.target.value)}
                          className="mt-1 bg-background"
                        />
                      </div>
                    )}
                    {/* Show PIX key when a PIX method is selected */}
                    {paymentMethod && (() => {
                      const selectedPm = activePaymentMethods.find(m => m.name === paymentMethod);
                      if (selectedPm?.pix_key) {
                        return (
                          <div className="mt-3 p-3 bg-accent/50 border border-border rounded-lg">
                            <p className="text-sm font-medium text-foreground">🔑 Chave PIX:</p>
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-sm font-mono select-all text-muted-foreground break-all flex-1">{selectedPm.pix_key}</p>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(selectedPm.pix_key!);
                                  toast.success('Chave PIX copiada!');
                                }}
                                className="shrink-0 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                              >
                                Copiar
                              </button>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                </div>

                <div className="border-t pt-4 space-y-2">
                  {/* Cupom de desconto (floricultura: só aparece se a loja tiver cupom ativo) */}
                  {(!isFlorist || publicCoupons.length > 0 || appliedCoupon) && (
                  <div className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Ticket className="h-4 w-4 text-primary" /> Cupom de desconto
                    </div>
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-mono font-bold text-foreground">{appliedCoupon.code}</p>
                          <p className="text-xs text-green-600">
                            {discountAmount > 0 && `-R$ ${formatPrice(discountAmount)}`}
                          </p>
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={handleRemoveCoupon}>
                          <XIcon className="h-4 w-4 mr-1" /> Remover
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Input
                          placeholder="Digite o código"
                          value={couponInput}
                          onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setCouponError(null); }}
                          className="font-mono uppercase h-9"
                        />
                        <Button type="button" size="sm" onClick={handleApplyCoupon}>Aplicar</Button>
                      </div>
                    )}
                    {couponError && <p className="text-xs text-destructive">{couponError}</p>}
                  </div>
                  )}
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>R$ {formatPrice(cartTotal)}</span>
                  </div>
                  {discountAmount > 0 && appliedCoupon && (
                    <div className="flex items-center justify-between text-green-600 font-medium">
                      <span>Desconto ({appliedCoupon.code})</span>
                      <span>-R$ {formatPrice(discountAmount)}</span>
                    </div>
                  )}
                  {deliveryFee > 0 && (
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Taxa de entrega</span>
                      <span>R$ {formatPrice(deliveryFee)}</span>
                    </div>
                  )}
                  {freeDeliveryRemaining > 0 && (
                    <p className="text-xs font-medium text-success">
                      Faltam R$ {formatPrice(freeDeliveryRemaining)} para frete grátis
                    </p>
                  )}
                  {isFreeDelivery && baseDeliveryFee > 0 && (
                    <div className="flex items-center justify-between text-success font-medium">
                      <span>Taxa de entrega</span>
                      <span>Grátis</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-green-600">R$ {formatPrice(orderTotal)}</span>
                  </div>
                </div>

                {!canOrder && (
                  <Alert variant="destructive" className="mb-3">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Estabelecimento fechado. Pedidos disponíveis apenas durante o horário de funcionamento.
                    </AlertDescription>
                  </Alert>
                )}

                {!isOpen && schedulingEnabled && (
                  <Alert className="mb-3 border-primary/30 bg-primary/5">
                    <Clock className="h-4 w-4 text-primary" />
                    <AlertDescription className="text-foreground">
                      ⏰ Estamos fora do horário, mas você pode deixar seu pedido agendado! Quando abrirmos, ele entrará na fila de produção.
                    </AlertDescription>
                  </Alert>
                )}

                <Button 
                  onClick={sendToWhatsApp} 
                  className="w-full" 
                  size="lg"
                  disabled={!canOrder || isSubmitting}
                >
                  <Send className="h-4 w-4 mr-2" />
                  {isSubmitting ? 'Enviando...' : !canOrder ? 'Estabelecimento fechado' : !isOpen ? '⏰ Agendar pedido' : 'Enviar pedido pelo WhatsApp'}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

    </>
  );
}
