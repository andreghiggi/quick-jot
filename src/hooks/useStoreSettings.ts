import { MULTI_PRINTER_SETTING_KEY, isMultiPrinterEnabled } from '@/lib/printStationRouting';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface StoreSettings {
  storePhone: string;
  bannerUrl: string;
  storeName: string;
  deliveryFeeCity: number;
  deliveryFeeInterior: number;
  deliveryFeeCityEnabled: boolean;
  deliveryFeeInteriorEnabled: boolean;
  deliveryMode: 'simple' | 'neighborhood';
  printerPaperSize: '58mm' | '80mm';
  showCardPendentes: boolean;
  showCardPreparando: boolean;
  showCardProntos: boolean;
  showCardEntregues: boolean;
  showCardTodos: boolean;
  showCardFaturamento: boolean;
  autoPrintSales: boolean;
  autoPrintNfce: boolean;
  menuLayout: 'v1' | 'v2';
  lateralScrollOptionals: boolean;
  enableDelivery: boolean;
  enablePickup: boolean;
  acceptOrderScheduling: boolean;
  floatingPhoto: boolean;
  buttonColor: string;
  estimatedWaitTime: string;
  featuredSectionName: string;
  pixKey: string;
  pixName: string;
  pixCity: string;
  autoPrintProductionTicket: boolean;
  autoConfirmOrders: boolean;
  multiPrinterEnabled: boolean;
  printLayout: 'v1' | 'v2' | 'v3';
  tefAutoPrintVias: 'none' | 'estabelecimento' | 'ambas';
  freeDeliveryEnabled: boolean;
  freeDeliveryMinOrder: number;
  scaleEnabled: boolean;
  scaleModel: string;
  scalePort: string;
  scaleBaudRate: string;
  drawerEnabled: boolean;
  drawerModel: string;
  drawerPin: string;
  drawerPulse: string;
}

// Cache compartilhado por empresa: dezenas de cards/telas abertas ao mesmo
// tempo reaproveitam UMA busca (evita rajadas de store_settings idênticas).
const SETTINGS_TTL_MS = 30_000;
const settingsCache = new Map<string, { ts: number; rows?: any[]; promise?: Promise<any[]> }>();

export function fetchStoreSettingsRows(companyId: string, force = false): Promise<any[]> {
  const now = Date.now();
  const hit = settingsCache.get(companyId);
  if (!force && hit) {
    if (hit.promise) return hit.promise;
    if (hit.rows && now - hit.ts < SETTINGS_TTL_MS) return Promise.resolve(hit.rows);
  }
  const promise = (async () => {
    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .eq('company_id', companyId);
    if (error) throw error;
    return data || [];
  })();
  settingsCache.set(companyId, { ts: now, rows: hit?.rows, promise });
  promise
    .then((rows) => settingsCache.set(companyId, { ts: Date.now(), rows }))
    .catch(() => {
      if (hit?.rows) settingsCache.set(companyId, { ts: hit.ts, rows: hit.rows });
      else settingsCache.delete(companyId);
    });
  return promise;
}

export function invalidateStoreSettings(companyId?: string) {
  if (companyId) settingsCache.delete(companyId); else settingsCache.clear();
}

interface UseStoreSettingsOptions {
  companyId?: string | null;
}

export function useStoreSettings(options: UseStoreSettingsOptions = {}) {
  const { companyId } = options;
  const [settings, setSettings] = useState<StoreSettings>({
    storePhone: '',
    bannerUrl: '',
    storeName: '',
    deliveryFeeCity: 0,
    deliveryFeeInterior: 0,
    deliveryFeeCityEnabled: true,
    deliveryFeeInteriorEnabled: true,
    deliveryMode: 'simple',
    printerPaperSize: '58mm',
    showCardPendentes: true,
    showCardPreparando: true,
    showCardProntos: true,
    showCardEntregues: true,
    showCardTodos: true,
    showCardFaturamento: true,
    autoPrintSales: false,
    autoPrintNfce: false,
    menuLayout: 'v1',
    lateralScrollOptionals: false,
    enableDelivery: true,
    enablePickup: true,
    acceptOrderScheduling: false,
    floatingPhoto: false,
    buttonColor: '#ef4444',
    estimatedWaitTime: '',
    featuredSectionName: 'Novidades',
    pixKey: '',
    pixName: '',
    pixCity: '',
    autoPrintProductionTicket: false,
    autoConfirmOrders: false,
    multiPrinterEnabled: false,
    printLayout: 'v2',
    tefAutoPrintVias: 'ambas',
    freeDeliveryEnabled: false,
    freeDeliveryMinOrder: 0,
    scaleEnabled: false,
    scaleModel: 'wind_d3',
    scalePort: 'COM1',
    scaleBaudRate: '9600',
    drawerEnabled: false,
    drawerModel: 'epson',
    drawerPin: '2',
    drawerPulse: 'medium',
  });
  const [loading, setLoading] = useState(true);
  const isInitialLoadRef = useRef(true);

  async function fetchSettings(force = false) {
    if (!companyId) {
      setLoading(false);
      return;
    }

    try {
      const data = await fetchStoreSettingsRows(companyId, force);

      const settingsMap: Record<string, string> = {};
      (data || []).forEach((item) => {
        settingsMap[item.key] = item.value || '';
      });

      setSettings({
        storePhone: settingsMap['store_phone'] || '',
        bannerUrl: settingsMap['banner_url'] || '',
        storeName: settingsMap['store_name'] || '',
        deliveryFeeCity: parseFloat(settingsMap['delivery_fee_city']) || 0,
        deliveryFeeInterior: parseFloat(settingsMap['delivery_fee_interior']) || 0,
        deliveryFeeCityEnabled: settingsMap['delivery_fee_city_enabled'] !== 'false',
        deliveryFeeInteriorEnabled: settingsMap['delivery_fee_interior_enabled'] !== 'false',
        deliveryMode: (settingsMap['delivery_mode'] as 'simple' | 'neighborhood') || 'simple',
        printerPaperSize: (settingsMap['printer_paper_size'] as '58mm' | '80mm') || '58mm',
        showCardPendentes: settingsMap['show_card_pendentes'] !== 'false',
        showCardPreparando: settingsMap['show_card_preparando'] !== 'false',
        showCardProntos: settingsMap['show_card_prontos'] !== 'false',
        showCardEntregues: settingsMap['show_card_entregues'] !== 'false',
        showCardTodos: settingsMap['show_card_todos'] !== 'false',
        showCardFaturamento: settingsMap['show_card_faturamento'] !== 'false',
        autoPrintSales: settingsMap['auto_print_sales'] === 'true',
        autoPrintNfce: settingsMap['auto_print_nfce'] === 'true',
        menuLayout: (settingsMap['menu_layout'] as 'v1' | 'v2') || 'v1',
        lateralScrollOptionals: settingsMap['lateral_scroll_optionals'] === 'true',
        enableDelivery: settingsMap['enable_delivery'] !== 'false',
        enablePickup: settingsMap['enable_pickup'] !== 'false',
        acceptOrderScheduling: settingsMap['accept_order_scheduling'] === 'true',
        floatingPhoto: settingsMap['floating_photo'] === 'true',
        buttonColor: settingsMap['button_color'] || '#ef4444',
        estimatedWaitTime: settingsMap['estimated_wait_time'] || '',
        featuredSectionName: settingsMap['featured_section_name'] || 'Novidades',
        pixKey: settingsMap['pix_key'] || '',
        pixName: settingsMap['pix_name'] || '',
        pixCity: settingsMap['pix_city'] || '',
        autoPrintProductionTicket: settingsMap['auto_print_production_ticket'] === 'true',
        autoConfirmOrders: settingsMap['auto_confirm_orders'] === 'true',
        multiPrinterEnabled: isMultiPrinterEnabled(settingsMap[MULTI_PRINTER_SETTING_KEY]),
        printLayout: (settingsMap['print_layout'] as 'v1' | 'v2' | 'v3') || 'v2',
        tefAutoPrintVias: ((settingsMap['tef_auto_print_vias'] as 'none' | 'estabelecimento' | 'ambas') || 'ambas'),
        freeDeliveryEnabled: settingsMap['free_delivery_enabled'] === 'true',
        freeDeliveryMinOrder: parseFloat(settingsMap['free_delivery_min_order']) || 0,
        scaleEnabled: settingsMap['scale_enabled'] === 'true',
        scaleModel: settingsMap['scale_model'] || 'wind_d3',
        scalePort: settingsMap['scale_port'] || 'COM1',
        scaleBaudRate: settingsMap['scale_baud_rate'] || '9600',
        drawerEnabled: settingsMap['drawer_enabled'] === 'true',
        drawerModel: settingsMap['drawer_model'] || 'epson',
        drawerPin: settingsMap['drawer_pin'] || '2',
        drawerPulse: settingsMap['drawer_pulse'] || 'medium',
      });
    } catch (error) {
      console.error('Error fetching store settings:', error);
    } finally {
      if (isInitialLoadRef.current) {
        isInitialLoadRef.current = false;
      }
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSettings();
  }, [companyId]);

  async function updateSetting(key: string, value: string): Promise<boolean> {
    try {
      if (!companyId) {
        toast.error('Empresa não identificada');
        return false;
      }

      // First check if setting exists for this company
      const { data: existing } = await supabase
        .from('store_settings')
        .select('id')
        .eq('key', key)
        .eq('company_id', companyId)
        .maybeSingle();

      if (existing) {
        // Update existing setting
        const { error } = await supabase
          .from('store_settings')
          .update({
            value,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        // Insert new setting
        const { error } = await supabase
          .from('store_settings')
          .insert({
            key,
            value,
            company_id: companyId || null,
          });

        if (error) throw error;
      }

      await fetchSettings(true);
      return true;
    } catch (error) {
      console.error('Error updating setting:', error);
      toast.error('Erro ao salvar configuração');
      return false;
    }
  }

  async function saveStorePhone(phone: string): Promise<boolean> {
    const result = await updateSetting('store_phone', phone);
    if (result) {
      toast.success('Número salvo!');
    }
    return result;
  }

  async function saveBannerUrl(url: string): Promise<boolean> {
    const result = await updateSetting('banner_url', url);
    if (result) {
      toast.success('Banner salvo!');
    }
    return result;
  }

  async function saveStoreName(name: string): Promise<boolean> {
    const result = await updateSetting('store_name', name);
    if (result) {
      toast.success('Nome da loja salvo!');
    }
    return result;
  }

  async function saveDeliveryFeeCity(value: number): Promise<boolean> {
    const result = await updateSetting('delivery_fee_city', value.toString());
    if (result) {
      toast.success('Taxa cidade salva!');
    }
    return result;
  }

  async function saveDeliveryFeeInterior(value: number): Promise<boolean> {
    const result = await updateSetting('delivery_fee_interior', value.toString());
    if (result) {
      toast.success('Taxa interior salva!');
    }
    return result;
  }

  async function saveCardVisibility(cardKey: string, visible: boolean): Promise<boolean> {
    const result = await updateSetting(cardKey, visible.toString());
    return result;
  }

  return {
    settings,
    loading,
    saveStorePhone,
    saveBannerUrl,
    saveStoreName,
    saveDeliveryFeeCity,
    saveDeliveryFeeInterior,
    saveCardVisibility,
    updateSetting,
    refetch: () => fetchSettings(true),
  };
}
