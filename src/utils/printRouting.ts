import { supabase } from '@/integrations/supabase/client';
import { z } from 'zod';
import {
  generateProductionTicketHTML,
  type OrderTicketType,
  type PrintLayoutVersion,
} from '@/utils/printProductionTicket';
import {
  MULTI_PRINTER_SETTING_KEY,
  SINGLE_PRINTER_ROUTING,
  buildPrintRouting,
  groupByStation,
  isMultiPrinterEnabled,
  resolveStationId,
  type PrintRouting,
} from '@/lib/printStationRouting';

export interface ProductionJob {
  station_id: string | null;
  items: any[];
}

/**
 * Agrupa uma lista de itens por estação de impressão (via categoria).
 * Mantém a ordem original dos itens dentro de cada grupo.
 *
 * Se a loja não tiver estações/vínculos, retorna um único grupo com
 * `station_id = null` — comportamento idêntico ao fluxo antigo.
 */
export async function groupItemsByStation<T>(
  companyId: string,
  items: T[],
  getCategoryName: (item: T) => string | null | undefined,
  getSubcategoryId?: (item: T) => string | null | undefined,
  publicMenu = false,
): Promise<{ station_id: string | null; items: T[] }[]> {
  if (items.length === 0) return [];
  const { routing, categoryIdByName } = await loadPrintRouting(companyId, publicMenu);
  return groupByStation(routing, items, (item) => {
    const catName = getCategoryName(item);
    return {
      categoryId: catName ? categoryIdByName.get(catName) ?? null : null,
      subcategoryId: getSubcategoryId?.(item) ?? null,
    };
  });
}

export interface LoadedPrintRouting {
  routing: PrintRouting;
  stationNameById: Map<string, string>;
  categoryIdByName: Map<string, string>;
  /** Recibo: primeira estação cadastrada com 2 impressoras; null com 1 impressora. */
  receiptStationId: string | null;
}

/**
 * Lê o modo da loja. Canais públicos usam um snapshot seguro por empresa.
 * Modo único ou ausência confirmada de estações usam a impressora principal;
 * falhas do snapshot público são propagadas para não desviar os documentos.
 */
export async function loadPrintRouting(companyId: string, publicMenu = false): Promise<LoadedPrintRouting> {
  const single = (): LoadedPrintRouting => ({
    routing: SINGLE_PRINTER_ROUTING,
    stationNameById: new Map(),
    categoryIdByName: new Map(),
    receiptStationId: null,
  });
  // One opt-in, company-scoped snapshot for all public order channels.
  // Authenticated operator paths keep their existing reads.
  if (publicMenu) {
    const { data, error } = await supabase.rpc('get_menu_print_routing', {
      _company_id: companyId,
    });
    if (error) throw new Error(`Não foi possível ler as impressoras do Cardápio Online: ${error.message}`);
    const snapshot = z.object({
      enabled: z.boolean(),
      stations: z.array(z.object({ id: z.string(), name: z.string() })),
      mappings: z.array(z.object({ category_id: z.string(), station_id: z.string() })),
      subcategories: z.array(z.object({ id: z.string(), category_id: z.string().nullable(), print_station_id: z.string().nullable() })),
      categories: z.array(z.object({ id: z.string(), name: z.string() })),
    }).parse(data);
    // Confirmed empty setup is safe to use the principal printer. A failed
    // read is not an empty setup and must never take this fallback.
    if (!snapshot.enabled || !snapshot.stations.length) return single();
    return {
      routing: buildPrintRouting({ enabled: true, stationIds: snapshot.stations.map(s => s.id),
        categoryMappings: snapshot.mappings.map(m => ({ category_id: m.category_id, station_id: m.station_id })),
        subcategories: snapshot.subcategories.map(s => ({ id: s.id, category_id: s.category_id, print_station_id: s.print_station_id })) }),
      stationNameById: new Map(snapshot.stations.map(s => [s.id, s.name])),
      categoryIdByName: new Map(snapshot.categories.map(c => [c.name, c.id])),
      receiptStationId: snapshot.stations[0].id,
    };
  }
  try {
    const { data: flag, error: flagError } = await supabase
      .from('store_settings')
      .select('value')
      .eq('company_id', companyId)
      .eq('key', MULTI_PRINTER_SETTING_KEY)
      .limit(1);
    if (flagError || !isMultiPrinterEnabled(flag?.[0]?.value)) return single();

    const [stations, mappings, subcategories, categories] = await Promise.all([
      supabase
        .from('print_stations' as never)
        .select('id, name')
        .eq('company_id', companyId)
        .order('created_at', { ascending: true }),
      supabase
        .from('category_print_stations' as never)
        .select('category_id, station_id')
        .eq('company_id', companyId),
      supabase
        .from('subcategories')
        .select('id, category_id, print_station_id' as never)
        .eq('company_id', companyId),
      supabase.from('categories').select('id, name').eq('company_id', companyId),
    ]);
    if (stations.error || mappings.error || subcategories.error || categories.error) {
      console.warn('[PrintRouting] Roteamento indisponível; usando impressora principal', {
        stations: stations.error?.message,
        mappings: mappings.error?.message,
        subcategories: subcategories.error?.message,
        categories: categories.error?.message,
      });
      return single();
    }

    const stationRows = (stations.data ?? []) as unknown as { id: string; name: string }[];
    return {
      routing: buildPrintRouting({
        enabled: true,
        stationIds: stationRows.map((s) => s.id),
        categoryMappings: (mappings.data ?? []) as unknown as { category_id: string; station_id: string }[],
        subcategories: (subcategories.data ?? []) as unknown as {
          id: string;
          category_id: string | null;
          print_station_id?: string | null;
        }[],
      }),
      stationNameById: new Map(stationRows.map((s) => [s.id, s.name])),
      categoryIdByName: new Map(((categories.data ?? []) as { id: string; name: string }[]).map((c) => [c.name, c.id])),
      receiptStationId: stationRows[0]?.id ?? null,
    };
  } catch (e) {
    console.error('[PrintRouting] Falha ao ler o modo de impressão:', e);
    return single();
  }
}


async function enqueueProductionByStationLegacy(
  companyId: string,
  orderId: string,
  items: any[],
  orderNumber: string,
  customerName: string | null | undefined,
  orderOrigin: string = 'cardápio'
) {
  try {
    const customerLabel = customerName?.trim() || 'Cliente não informado';
    // 1. Fetch category mappings and category settings
    const [{ routing }, { data: dbCategories }] = await Promise.all([
      loadPrintRouting(companyId),
      supabase
        .from('categories')
        .select('id, name, production_print')
        .eq('company_id', companyId)
    ]);

    const categoryMapByName: Record<string, { id: string, production_print: boolean }> = {};
    dbCategories?.forEach(c => {
      categoryMapByName[c.name] = { id: c.id, production_print: c.production_print ?? true };
    });

    // 1b. Resolve categoria pelo produto quando o item não trouxer essa info
    const productIds = Array.from(
      new Set(
        items
          .map((i: any) => i.product_id || i.productId || i.product?.id)
          .filter((id: any) => typeof id === 'string' && id.length > 0)
      )
    );

    // `products` guarda apenas o NOME da categoria; o id vem de `categories`.
    const productInfo: Record<string, { category: string | null; category_id: string | null; subcategory_id: string | null }> = {};
    if (productIds.length > 0) {
      const { data: prods } = await supabase
        .from('products')
        .select('id, category, subcategory_id')
        .in('id', productIds as string[]);
      prods?.forEach((p: any) => {
        const catName = p.category ?? null;
        productInfo[p.id] = {
          category: catName,
          category_id: catName ? (categoryMapByName[catName]?.id ?? null) : null,
          subcategory_id: p.subcategory_id ?? null,
        };
      });
    }

    // 2. Group items by station
    const stationGroups: Record<string, any[]> = {};
    const defaultItems: any[] = [];

    items.forEach(item => {
      const productId = item.product_id || (item as any).productId || item.product?.id;
      const prod = productId ? productInfo[productId] : undefined;

      const categoryName = item.category || (item as any).category_name || prod?.category;
      const categoryInfo = categoryName ? categoryMapByName[categoryName] : null;

      // Skip if production print is disabled for this category
      if (categoryInfo && categoryInfo.production_print === false) {
        console.log(`[PrintRouting] Skipping item ${item.name} - production print disabled for category ${categoryName}`);
        return;
      }

      // Find category_id for the item
      const categoryId =
        item.product?.category_id ||
        item.category_id ||
        prod?.category_id ||
        categoryInfo?.id;
      const subcategoryId =
        item.subcategoryId || item.subcategory_id || item.product?.subcategoryId || prod?.subcategory_id || null;
      const stationId = resolveStationId(routing, { categoryId, subcategoryId });

      if (stationId) {
        if (!stationGroups[stationId]) stationGroups[stationId] = [];
        stationGroups[stationId].push(item);
      } else {
        defaultItems.push(item);
      }
    });


    // 3. Create jobs (Using HTML generation or JSON as per script requirements)
    const jobs: any[] = [];

    // Helper to format production ticket text (Simple version for script consumption)
    const generateSimpleText = async (items: any[]) => {
      // For V2 layout, we fetch the full HTML from generateProductionTicketHTML
      // but only for the specific items of this station.
      const { generateProductionTicketHTML, parseNotes } = await import('@/utils/printProductionTicket');
      const { computeReadyOffsetMinutes } = await import('@/utils/estimatedReadyOffset');
      
      // Fetch store settings for this company to check print_layout
      const { data: settingsData } = await supabase
        .from('store_settings')
        .select('key, value')
        .eq('company_id', companyId);
      
      const settings: Record<string, string> = {};
      settingsData?.forEach(s => settings[s.key] = s.value);
      
      const printLayout = (settings['print_layout'] as any) || 'v2';
      const paperSize = (settings['printer_paper_size'] as any) || '58mm';
      const estimatedWaitTime = settings['estimated_wait_time'];
      const showReady = printLayout === 'v2';

      if (printLayout === 'v2') {

        const { data: orderData } = await supabase
          .from('orders')
          .select('*')
          .eq('id', orderId)
          .single();

        const html = generateProductionTicketHTML({
          tabNumber: (orderData as any)?.daily_number || parseInt(orderNumber.replace('#', '')) || 0,
          tableNumber: (orderData as any)?.table_number,
          customerName: customerLabel,
          items: items.map((i) => ({
            productName: i.name,
            quantity: i.quantity,
            notes: i.notes || null,
            groupedOptionals: i.product?.groupedOptionals || i.groupedOptionals
          })),
          createdAt: new Date(),
          paperSize: paperSize,
          referenceLabel: (orderData as any)?.short_code
            ? `PEDIDO ${(orderData as any).short_code}`
            : (orderData as any)?.order_code || `PEDIDO #${orderNumber}`,
          companyId: companyId,
          layout: 'v2',
          showReadyTime: showReady,
          readyOffsetMinutes: showReady ? computeReadyOffsetMinutes(estimatedWaitTime, 30) : undefined,
          orderType: (orderData as any)?.origin === 'mesa' ? 'table' : (orderData as any)?.origin === 'balcao' ? 'counter' : ((orderData as any)?.delivery_address ? 'delivery' : 'pickup'),
          deliveryAddress: (orderData as any)?.delivery_address
        });

        return `<!--HTML_START-->${html}<!--HTML_END-->`;
      }


      // Fallback to simple text for V1 or others if not V2
      let text = `PEDIDO #${orderNumber}\n`;
       text += `CLIENTE: ${customerLabel}\n`;
      text += `ORIGEM: ${orderOrigin}\n`;
      text += `DATA: ${new Date().toLocaleString('pt-BR')}\n`;
      text += `--------------------------------\n`;
      items.forEach(item => {
        text += `${item.quantity}x ${item.name}\n`;
        if (item.notes) {
          const { additionals, observations } = parseNotes(item.notes);
          additionals.forEach(a => text += `  + ${a.toUpperCase()}\n`);
          observations.forEach(o => text += `  * ${o.toUpperCase()}\n`);
        }
      });
      text += `--------------------------------\n`;

      // Amore Mio legacy compatibility: if somehow V2 is disabled but it's Amore Mio, 
      // we still wrap in html/body so the script 1.6.2 parser can at least extract text.
      return `<html><body><pre>${text}</pre></body></html>`;
    };

    // Jobs for specific stations
    for (const [stationId, groupItems] of Object.entries(stationGroups)) {
      jobs.push({
        company_id: companyId,
        label: `Produção #${orderNumber} - ${customerLabel}`,
        html_content: await generateSimpleText(groupItems),
        station_id: stationId,
        job_type: 'production',
        printed: false
      });
    }

    // Job for default station (no mapping)
    if (defaultItems.length > 0) {
      jobs.push({
        company_id: companyId,
        label: `Produção #${orderNumber} - ${customerLabel}`,
        html_content: await generateSimpleText(defaultItems),
        station_id: null,
        job_type: 'production',
        printed: false
      });
    }

    if (jobs.length > 0) {
      const { error } = await supabase
        .from('print_queue')
        .insert(jobs);
      
      if (error) throw error;
      console.log(`[PrintRouting] Successfully enqueued ${jobs.length} production jobs for order ${orderNumber}`);
    } else {
      console.log(`[PrintRouting] No production jobs to enqueue for order ${orderNumber}`);
    }

    return true;
  } catch (error) {
    console.error('Error enqueuing production jobs:', error);
    return false;
  }
}

export interface RoutablePrintItem {
  productName: string;
  quantity: number;
  notes?: string | null;
  description?: string | null;
  groupedOptionals?: { groupName: string; items: string }[];
  categoryId?: string | null;
  subcategoryId?: string | null;
}

export interface ProductionTicketBase {
  tabNumber: number;
  tableNumber?: number;
  customerName?: string | null;
  createdAt: Date;
  paperSize?: '58mm' | '80mm';
  referenceLabel?: string;
  layout?: PrintLayoutVersion;
  companyId?: string;
  orderType?: OrderTicketType;
  showReadyTime?: boolean;
  readyOffsetMinutes?: number;
  deliveryAddress?: string | null;
}

function stripCategoryId(item: RoutablePrintItem) {
  const { categoryId: _c, subcategoryId: _s, ...rest } = item;
  return rest;
}

async function enqueueProductionByStationParams(params: {
  companyId: string;
  items: RoutablePrintItem[];
  ticketBase: ProductionTicketBase;
  labelPrefix: string;
  sourceOrderId?: string;
}): Promise<number> {
  const { companyId, items, ticketBase, labelPrefix } = params;
  if (!items.length) return 0;

  const { routing, stationNameById } = await loadPrintRouting(companyId);

  const insertJob = async (
    stationItems: RoutablePrintItem[],
    stationId: string | null,
    stationLabel: string,
  ) => {
    const ref = ticketBase.referenceLabel
      ? `${ticketBase.referenceLabel} — ${stationLabel}`
      : stationLabel;

    const html = generateProductionTicketHTML({
      ...ticketBase,
      items: stationItems.map(stripCategoryId),
      referenceLabel: ref,
    });

    const { error } = await supabase.from('print_queue').insert({
      company_id: companyId,
      html_content: html,
      label: `${labelPrefix} (${stationLabel})`,
      station_id: stationId,
      job_type: 'production',
      printed: false,
    } as never);
    if (error) throw error;
  };

  if (!routing.enabled || routing.stationIds.size === 0) {
    const html = generateProductionTicketHTML({
      ...ticketBase,
      items: items.map(stripCategoryId),
    });
    const { error } = await supabase.from('print_queue').insert({
      company_id: companyId,
      html_content: html,
      label: labelPrefix,
      station_id: null,
      job_type: 'production',
      printed: false,
    } as never);
    if (error) throw error;
    return 1;
  }

  const groups = groupByStation(routing, items, (i) => ({
    categoryId: i.categoryId,
    subcategoryId: i.subcategoryId,
  }));
  let count = 0;
  for (const { station_id: stationId, items: stationItems } of groups) {
    if (!stationItems.length) continue;
    const stationLabel = stationId ? (stationNameById.get(stationId) ?? 'Estação') : 'Geral';
    await insertJob(stationItems, stationId, stationLabel);
    count += 1;
  }
  return count;
}

/** Recibo completo → com 2 impressoras, primeira estação cadastrada; com 1 impressora, fila geral. */
export async function enqueueReceiptJob(params: {
  companyId: string;
  html: string;
  label: string;
  sourceOrderId?: string;
  publicMenu?: boolean;
}) {
  const { companyId, html, label, sourceOrderId } = params;

  const { receiptStationId: receiptStation } = await loadPrintRouting(companyId, params.publicMenu);

  const { error } = await supabase.from('print_queue').insert({
    id: sourceOrderId ?? undefined,
    company_id: companyId,
    html_content: html,
    label,
    station_id: receiptStation,
    job_type: 'receipt',
    printed: false,
  } as never);
  if (error && sourceOrderId && error.code === '23505') return;
  if (error) throw error;
}


type EnqueueProductionParams = {
  companyId: string;
  items: RoutablePrintItem[];
  ticketBase: ProductionTicketBase;
  labelPrefix: string;
  sourceOrderId?: string;
};

export async function enqueueProductionByStation(
  companyId: string,
  orderId: string,
  items: any[],
  orderNumber: string,
  customerName: string | null | undefined,
  orderOrigin?: string,
): Promise<boolean>;
export async function enqueueProductionByStation(
  params: EnqueueProductionParams,
): Promise<number>;
export async function enqueueProductionByStation(
  companyIdOrParams: string | EnqueueProductionParams,
  orderId?: string,
  items?: any[],
  orderNumber?: string,
  customerName?: string,
  orderOrigin?: string,
): Promise<boolean | number> {
  if (typeof companyIdOrParams === 'object') {
    return enqueueProductionByStationParams(companyIdOrParams);
  }
  if (!orderId || !items || !orderNumber) {
    throw new Error('Dados incompletos para enviar a comanda à impressão');
  }
  return enqueueProductionByStationLegacy(
    companyIdOrParams,
    orderId,
    items,
    orderNumber,
    customerName,
    orderOrigin,
  );
}

/**
 * Impressões de "Adicionar itens" (edição de pedido em preparação).
 * Multi-impressoras: uma comanda por estação da categoria/subcategoria e
 * recibo na estação de recibos. Impressora única: as mesmas linhas de antes.
 */
export function planOrderEditJobs<T>(
  loaded: LoadedPrintRouting,
  input: {
    companyId: string;
    deltaItems: T[];
    getCategoryName: (item: T) => string | null | undefined;
    getSubcategoryId: (item: T) => string | null | undefined;
    buildProductionHtml: (items: T[]) => string;
    productionLabel: string;
    receipt?: { html: string; label: string } | null;
  },
): Record<string, unknown>[] {
  const { routing, categoryIdByName, receiptStationId } = loaded;
  const multi = routing.enabled && routing.stationIds.size > 0;
  const jobs: Record<string, unknown>[] = [];

  if (input.deltaItems.length > 0) {
    if (!multi) {
      jobs.push({
        company_id: input.companyId,
        html_content: input.buildProductionHtml(input.deltaItems),
        label: input.productionLabel,
      });
    } else {
      const groups = groupByStation(routing, input.deltaItems, (item) => {
        const name = input.getCategoryName(item);
        return {
          categoryId: name ? categoryIdByName.get(name) ?? null : null,
          subcategoryId: input.getSubcategoryId(item) ?? null,
        };
      });
      for (const group of groups) {
        if (!group.items.length) continue;
        jobs.push({
          company_id: input.companyId,
          html_content: input.buildProductionHtml(group.items),
          label: input.productionLabel,
          station_id: group.station_id,
          job_type: 'production',
          printed: false,
        });
      }
    }
  }

  if (input.receipt) {
    jobs.push({
      company_id: input.companyId,
      html_content: input.receipt.html,
      label: input.receipt.label,
      ...(multi && receiptStationId
        ? { station_id: receiptStationId, job_type: 'receipt', printed: false }
        : {}),
    });
  }
  return jobs;
}

export async function enqueueOrderEditPrints<T>(
  input: Parameters<typeof planOrderEditJobs<T>>[1],
): Promise<number> {
  const loaded = await loadPrintRouting(input.companyId);
  const jobs = planOrderEditJobs(loaded, input);
  for (const job of jobs) {
    const { error } = await supabase.from('print_queue').insert(job as never);
    if (error) throw error;
  }
  return jobs.length;
}
