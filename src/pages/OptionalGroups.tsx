import { useCompanyProfile } from '@/hooks/useCompanyProfile';
import { useState, useRef, useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuthContext } from '@/contexts/AuthContext';
import { useOptionalGroups, OptionalGroup } from '@/hooks/useOptionalGroups';
import { useCategories } from '@/hooks/useCategories';
import { useProducts } from '@/hooks/useProducts';
import { supabase } from '@/integrations/supabase/client';
import { uploadCompressedImage } from '@/utils/imageUtils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { Plus, Trash2, Pencil, Upload, Loader2, FileImage, Eye, Check, Package, Layers, Camera, ImageIcon, LayoutList, LayoutGrid, ChevronUp, ChevronDown, Copy, Search } from 'lucide-react';

interface ExtractedGroup {
  name: string;
  items: { name: string; price: number; section: string | null; description: string | null }[];
  selected: boolean;
}

export default function OptionalGroups() {
  const { company } = useAuthContext();
  const { profileText } = useCompanyProfile(company?.id);
  const { groups, loading, addGroup, updateGroup, duplicateGroup, deleteGroup, addItem, addItemsBulk, updateItem, deleteItem, setCategoryLinks, setProductLinks, moveGroup, moveSection } = useOptionalGroups({ companyId: company?.id });
  const { categories } = useCategories({ companyId: company?.id });
  const { products } = useProducts({ companyId: company?.id });

  // Dialog states
  const [isNewGroupOpen, setIsNewGroupOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<OptionalGroup | null>(null);
  const [isAssociateOpen, setIsAssociateOpen] = useState(false);
  const [associatingGroup, setAssociatingGroup] = useState<OptionalGroup | null>(null);
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [addItemGroupId, setAddItemGroupId] = useState<string | null>(null);

  // New group form
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMin, setNewGroupMin] = useState(0);
  const [newGroupMax, setNewGroupMax] = useState(0);
  const [newGroupMaxPerItem, setNewGroupMaxPerItem] = useState(1);
  // Seções + itens no momento da criação do grupo
  type DraftItem = { name: string; price: string; description: string };
  type DraftSection = { name: string; items: DraftItem[] };
  const [newGroupSections, setNewGroupSections] = useState<DraftSection[]>([
    { name: '', items: [{ name: '', price: '', description: '' }] },
  ]);

  // New item form
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemSection, setNewItemSection] = useState('');
  const [newItemDescription, setNewItemDescription] = useState('');

  // Edit item state
  const [editingItem, setEditingItem] = useState<{ id: string; name: string; price: string; active: boolean; section: string; description: string } | null>(null);

  // Association state
  const [selectedCatIds, setSelectedCatIds] = useState<string[]>([]);
  const [selectedProdIds, setSelectedProdIds] = useState<string[]>([]);
  const [prodOverrides, setProdOverrides] = useState<Record<string, { min: number | null; max: number | null }>>({});

  // Import state
  const [importStep, setImportStep] = useState<'idle' | 'preview' | 'review'>('idle');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreviewUrl, setImportPreviewUrl] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [extractedGroups, setExtractedGroups] = useState<ExtractedGroup[]>([]);
  const [importWithSections, setImportWithSections] = useState(true);
  const [mergeIntoSingleGroup, setMergeIntoSingleGroup] = useState(false);
  const [mergedGroupName, setMergedGroupName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Busca + agrupamento visual por categoria
  const [searchQuery, setSearchQuery] = useState('');
  const [groupByCategory, setGroupByCategory] = useState(true);

  // --- Handlers ---

  async function handleCreateGroup() {
    if (!newGroupName.trim()) {
      toast.error('Informe o nome do grupo');
      return;
    }
    const groupData: any = { name: newGroupName.trim(), minSelect: newGroupMin, maxSelect: newGroupMax };
    groupData.maxQuantityPerItem = newGroupMaxPerItem;
    const groupId = await addGroup(groupData);

    // Coletar itens das seções (ignorando seções/itens em branco)
    if (groupId) {
      const bulkItems: { name: string; price: number; section: string | null; description: string | null }[] = [];
      newGroupSections.forEach(sec => {
        const sectionName = sec.name.trim();
        sec.items.forEach(it => {
          const itemName = it.name.trim();
          if (!itemName) return;
          bulkItems.push({
            name: itemName,
            price: parseFloat(it.price) || 0,
            section: sectionName || null,
            description: it.description.trim() || null,
          });
        });
      });
      if (bulkItems.length > 0) {
        await addItemsBulk(groupId, bulkItems);
      }
    }

    setNewGroupName('');
    setNewGroupMin(0);
    setNewGroupMax(0);
    setNewGroupMaxPerItem(1);
    setNewGroupSections([{ name: '', items: [{ name: '', price: '', description: '' }] }]);
    setIsNewGroupOpen(false);
  }

  async function handleUpdateGroup() {
    if (!editingGroup) return;
    const updateData: any = {
      name: editingGroup.name,
      minSelect: editingGroup.minSelect,
      maxSelect: editingGroup.maxSelect,
      active: editingGroup.active,
      layout: editingGroup.layout,
    };
    updateData.maxQuantityPerItem = (editingGroup as any).maxQuantityPerItem ?? 1;
    updateData.waiterOnly = editingGroup.waiterOnly ?? false;
    await updateGroup(editingGroup.id, updateData);
    setEditingGroup(null);
  }

  async function handleAddItem() {
    if (!addItemGroupId || !newItemName.trim()) {
      toast.error('Informe o nome do item');
      return;
    }
    await addItem(addItemGroupId, {
      name: newItemName.trim(),
      price: parseFloat(newItemPrice) || 0,
      section: newItemSection.trim() || null,
      description: newItemDescription.trim() || null,
    });
    setNewItemName('');
    setNewItemPrice('');
    setNewItemSection('');
    setNewItemDescription('');
    setIsAddItemOpen(false);
    setAddItemGroupId(null);
  }

  async function handleEditItem() {
    if (!editingItem) return;
    if (!editingItem.name.trim()) {
      toast.error('Informe o nome do item');
      return;
    }
    await updateItem(editingItem.id, {
      name: editingItem.name.trim(),
      price: parseFloat(editingItem.price) || 0,
      active: editingItem.active,
      section: editingItem.section.trim() ? editingItem.section.trim() : null,
      description: editingItem.description.trim() ? editingItem.description.trim() : null,
    });
    setEditingItem(null);
  }

  function openAssociate(group: OptionalGroup) {
    setAssociatingGroup(group);
    setSelectedCatIds([...group.categoryIds]);
    setSelectedProdIds([...group.productIds]);
    // Load existing overrides
    const overridesMap: Record<string, { min: number | null; max: number | null }> = {};
    group.productOverrides?.forEach(o => {
      overridesMap[o.productId] = { min: o.minSelectOverride, max: o.maxSelectOverride };
    });
    setProdOverrides(overridesMap);
    setIsAssociateOpen(true);
  }

  async function handleSaveAssociations() {
    if (!associatingGroup) return;
    await setCategoryLinks(associatingGroup.id, selectedCatIds);
    await setProductLinks(associatingGroup.id, selectedProdIds, prodOverrides);
    toast.success('Associações salvas!');
    setIsAssociateOpen(false);
    setAssociatingGroup(null);
  }

  function toggleCatId(id: string) {
    setSelectedCatIds(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  }

  function toggleProdId(id: string) {
    setSelectedProdIds(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
    // Clean overrides when removing
    if (selectedProdIds.includes(id)) {
      setProdOverrides(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  // --- Import handlers ---

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setImportFile(f);
    if (f.type.startsWith('image/')) {
      setImportPreviewUrl(URL.createObjectURL(f));
    } else {
      setImportPreviewUrl(null);
    }
    setImportStep('preview');
  }

  async function handleExtract() {
    if (!importFile || !company?.id) return;
    setIsExtracting(true);
    try {
      const fileExt = importFile.name.split('.').pop();
      const fileName = `optionals-import/${company.id}/${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('product-images').upload(fileName, importFile);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(fileName);

      const { data, error } = await supabase.functions.invoke('extract-optionals', {
        body: { imageUrl: publicUrl }
      });
      if (error) throw error;

      if (data?.groups && Array.isArray(data.groups)) {
        const mapped: ExtractedGroup[] = data.groups.map((g: any) => ({
          name: g.name || 'Sem nome',
          items: (g.items || []).map((i: any) => ({
            name: i.name || '',
            price: parseFloat(i.price) || 0,
            section: i.section && String(i.section).trim() ? String(i.section).trim() : null,
            description: i.description && String(i.description).trim() ? String(i.description).trim() : null,
          })),
          selected: true,
        }));
        setExtractedGroups(mapped);
        // Liga "criar com seções" automaticamente se a IA detectou alguma seção
        const hasAnySection = mapped.some(g => g.items.some(it => !!it.section));
        setImportWithSections(hasAnySection);
        // Se a IA não detectou seções DENTRO dos grupos, mas retornou vários grupos
        // (ex.: FRUTAS, CREMES, COBERTURAS separados), provavelmente são seções
        // de um único grupo. Sugere mesclar.
        const suggestMerge = !hasAnySection && mapped.length > 1;
        setMergeIntoSingleGroup(suggestMerge);
        setMergedGroupName(suggestMerge ? 'Turbine seu pedido' : '');
        setImportStep('review');
        toast.success(`${data.groups.length} grupos encontrados!`);
      } else {
        toast.error('Não foi possível extrair adicionais');
      }
    } catch (error: any) {
      console.error('Error extracting optionals:', error);
      toast.error(error.message || 'Erro ao processar');
    } finally {
      setIsExtracting(false);
    }
  }

  async function handleImport() {
    const selected = extractedGroups.filter(g => g.selected);
    if (selected.length === 0) {
      toast.error('Selecione pelo menos um grupo');
      return;
    }
    setIsImporting(true);
    try {
      if (mergeIntoSingleGroup) {
        const finalName = mergedGroupName.trim() || selected[0].name || 'Adicionais';
        const groupId = await addGroup({ name: finalName, minSelect: 0, maxSelect: 0 });
        if (groupId) {
          const itemsToInsert = selected.flatMap(eg =>
            eg.items.map(it => ({
              name: it.name,
              price: it.price,
              // Usa o nome do "grupo" extraído como seção (ex.: FRUTAS, CREMES)
              // se o item já tiver seção própria, mantém ela.
              section: it.section || eg.name || null,
              description: it.description || null,
            }))
          );
          if (itemsToInsert.length > 0) await addItemsBulk(groupId, itemsToInsert);
        }
        toast.success('Grupo único criado com seções!');
      } else {
        for (const eg of selected) {
          const groupId = await addGroup({ name: eg.name, minSelect: 0, maxSelect: 0 });
          if (groupId && eg.items.length > 0) {
            const itemsToInsert = eg.items.map(it => ({
              name: it.name,
              price: it.price,
              section: importWithSections ? (it.section || null) : null,
              description: it.description || null,
            }));
            await addItemsBulk(groupId, itemsToInsert);
          }
        }
        toast.success('Adicionais importados!');
      }
      resetImport();
    } catch {
      toast.error('Erro ao importar');
    } finally {
      setIsImporting(false);
    }
  }

  function resetImport() {
    setImportFile(null);
    setImportPreviewUrl(null);
    setExtractedGroups([]);
    setImportStep('idle');
  }

  // Group products by category for the association dialog
  const productsByCategory = useMemo(() => {
    const map: Record<string, typeof products> = {};
    products.forEach(p => {
      if (!map[p.category]) map[p.category] = [];
      map[p.category].push(p);
    });
    return map;
  }, [products]);

  if (!company?.id || loading) {
    return (
      <AppLayout title="Grupos de Adicionais">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  const headerActions = (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" onClick={() => cameraInputRef.current?.click()}>
        <Camera className="h-4 w-4 mr-2" />
        <span className="hidden sm:inline">Foto</span>
      </Button>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={cameraInputRef}
        onChange={handleFileSelect}
        className="hidden"
      />
      <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
        <Upload className="h-4 w-4 mr-2" />
        <span className="hidden sm:inline">Arquivo</span>
      </Button>
      <input
        type="file"
        accept="image/*,.pdf,.jpg,.jpeg,.png,.webp"
        ref={fileInputRef}
        onChange={handleFileSelect}
        className="hidden"
      />
      <Button onClick={() => setIsNewGroupOpen(true)}>
        <Plus className="h-4 w-4 mr-2" />
        <span className="hidden sm:inline">Novo Grupo</span>
      </Button>
    </div>
  );

  return (
    <AppLayout title="Grupos de Adicionais" actions={headerActions}>
      <div className="space-y-6">
        {/* Import flow */}
        {importStep === 'preview' && importFile && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Eye className="w-5 h-5" /> Preview do Arquivo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {importPreviewUrl && (
                <div className="max-h-72 overflow-auto rounded border">
                  <img src={importPreviewUrl} alt="Preview" className="w-full" />
                </div>
              )}
              {!importPreviewUrl && (
                <div className="bg-muted p-6 rounded-lg text-center">
                  <FileImage className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                  <p className="font-medium">{importFile.name}</p>
                </div>
              )}
              <div className="flex gap-3">
                <Button variant="outline" onClick={resetImport}>Cancelar</Button>
                <Button onClick={handleExtract} disabled={isExtracting}>
                  {isExtracting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processando...</> : <><Eye className="w-4 h-4 mr-2" />Extrair Adicionais</>}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {importStep === 'review' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Check className="w-5 h-5" /> Revisar Adicionais Extraídos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {extractedGroups.length > 1 && (
                <div className="flex items-start gap-3 p-3 rounded-lg border border-primary/30 bg-primary/5">
                  <Switch
                    id="merge-into-one"
                    checked={mergeIntoSingleGroup}
                    onCheckedChange={setMergeIntoSingleGroup}
                  />
                  <div className="flex-1 space-y-2">
                    <Label htmlFor="merge-into-one" className="cursor-pointer font-medium">
                      Mesclar em 1 grupo (cada grupo vira uma seção)
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Use quando os grupos extraídos (ex.: FRUTAS, CREMES, COBERTURAS) na verdade
                      pertencem a um único grupo (ex.: "Turbine seu açaí").
                    </p>
                    {mergeIntoSingleGroup && (
                      <Input
                        placeholder="Nome do grupo único (ex: Turbine seu açaí)"
                        value={mergedGroupName}
                        onChange={(e) => setMergedGroupName(e.target.value)}
                        className="h-9"
                      />
                    )}
                  </div>
                </div>
              )}
              {extractedGroups.some(g => g.items.some(it => !!it.section)) && (
                <div className="flex items-start gap-3 p-3 rounded-lg border bg-muted/40">
                  <Switch
                    id="import-with-sections"
                    checked={importWithSections}
                    onCheckedChange={setImportWithSections}
                  />
                  <div className="flex-1">
                    <Label htmlFor="import-with-sections" className="cursor-pointer font-medium">
                      Criar grupo com seções
                    </Label>
                    <p className="text-xs text-muted-foreground mt-0.5">{profileText('A IA identificou seções (ex: FRUTAS, CREMES, COBERTURAS) dentro dos grupos.\n                      Ative para preservar essa subdivisão no cardápio. Desative para importar como lista única.')}</p>
                  </div>
                </div>
              )}
              <ScrollArea className="max-h-[50vh]">
                <div className="space-y-4">
                  {extractedGroups.map((eg, gi) => (
                    <div key={gi} className={`border rounded-lg p-4 ${!eg.selected ? 'opacity-50' : ''}`}>
                      <div className="flex items-center gap-3 mb-3">
                        <Checkbox checked={eg.selected} onCheckedChange={() => setExtractedGroups(prev => prev.map((g, i) => i === gi ? { ...g, selected: !g.selected } : g))} />
                        <Input
                          value={eg.name}
                          onChange={(e) => setExtractedGroups(prev => prev.map((g, i) => i === gi ? { ...g, name: e.target.value } : g))}
                          className="h-8 font-semibold"
                        />
                      </div>
                      <div className="space-y-3 ml-8">
                        {(() => {
                          // Agrupa itens por seção quando o toggle estiver ligado
                          const useSections = importWithSections && eg.items.some(it => !!it.section);
                          if (!useSections) {
                            return (
                              <div className="space-y-1">
                                {eg.items.map((item, ii) => (
                                  <div key={ii} className="flex items-start gap-2 text-sm">
                                    <div className="flex-1">
                                      <div>{item.name}</div>
                                      {item.description && (
                                        <div className="text-xs text-muted-foreground leading-tight">{item.description}</div>
                                      )}
                                    </div>
                                    <span className="text-muted-foreground">R$ {item.price.toFixed(2)}</span>
                                  </div>
                                ))}
                              </div>
                            );
                          }
                          const bySection = new Map<string, { item: typeof eg.items[number]; idx: number }[]>();
                          eg.items.forEach((it, idx) => {
                            const key = it.section || 'Sem seção';
                            if (!bySection.has(key)) bySection.set(key, []);
                            bySection.get(key)!.push({ item: it, idx });
                          });
                          return Array.from(bySection.entries()).map(([sectionName, entries]) => (
                            <div key={sectionName} className="space-y-1">
                              <Badge variant="secondary" className="text-xs uppercase tracking-wide">{sectionName}</Badge>
                              <div className="space-y-1 pl-2 border-l-2 border-muted">
                                {entries.map(({ item, idx }) => (
                                  <div key={idx} className="flex items-start gap-2 text-sm">
                                    <div className="flex-1">
                                      <div>{item.name}</div>
                                      {item.description && (
                                        <div className="text-xs text-muted-foreground leading-tight">{item.description}</div>
                                      )}
                                    </div>
                                    <span className="text-muted-foreground">R$ {item.price.toFixed(2)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={resetImport}>Cancelar</Button>
                <Button onClick={handleImport} disabled={isImporting || extractedGroups.filter(g => g.selected).length === 0}>
                  {isImporting ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Importando...</>
                  ) : mergeIntoSingleGroup ? (
                    <><Check className="w-4 h-4 mr-2" />Importar como 1 grupo com {extractedGroups.filter(g => g.selected).length} seções</>
                  ) : (
                    <><Check className="w-4 h-4 mr-2" />Importar {extractedGroups.filter(g => g.selected).length} Grupos</>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Toolbar: busca + agrupamento */}
        {groups.length > 0 && importStep === 'idle' && (
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Buscar grupo ou item..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2 px-1">
              <Switch id="group-by-cat" checked={groupByCategory} onCheckedChange={setGroupByCategory} />
              <Label htmlFor="group-by-cat" className="cursor-pointer text-sm">Agrupar por categoria</Label>
            </div>
          </div>
        )}

        {/* Groups list */}
        {groups.length === 0 && importStep === 'idle' && (
          <Card>
            <CardContent className="py-12 text-center">
              <Layers className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg font-medium">Nenhum grupo de adicionais</p>
              <p className="text-muted-foreground mt-1">Crie grupos como "Molhos", "Bordas", "Proteínas" e associe a categorias ou produtos.</p>
            </CardContent>
          </Card>
        )}

        {(() => {
          if (groups.length === 0) return null;
          const q = searchQuery.trim().toLowerCase();
          const productNameById: Record<string, string> = {};
          products.forEach(p => { productNameById[p.id] = p.name; });
          const linkedProductNames = (g: OptionalGroup) =>
            g.productIds.map(pid => productNameById[pid]).filter(Boolean) as string[];
          const matches = (g: OptionalGroup) => {
            if (!q) return true;
            if (g.name.toLowerCase().includes(q)) return true;
            if (g.items.some(it => it.name.toLowerCase().includes(q))) return true;
            return linkedProductNames(g).some(n => n.toLowerCase().includes(q));
          };
          const filtered = groups.filter(matches);

          if (filtered.length === 0) {
            return (
              <Card>
                <CardContent className="py-8 text-center text-sm text-muted-foreground">
                  Nenhum grupo ou item encontrado para "{searchQuery}".
                </CardContent>
              </Card>
            );
          }

          const renderAccordion = (list: OptionalGroup[], keyPrefix: string) => (
            <Accordion type="multiple" className="space-y-3">
              {list.map(group => (
            <AccordionItem key={`${keyPrefix}-${group.id}`} value={`${keyPrefix}-${group.id}`} className="border rounded-lg px-4">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center gap-1 mr-2" onClick={(e) => e.stopPropagation()}>
                  <div className="relative group">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveGroup(group.id, 'up', list.map(g => g.id))} disabled={list.indexOf(group) === 0}>
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 text-xs text-white bg-gray-800 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">Mover para cima</span>
                  </div>
                  <div className="relative group">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveGroup(group.id, 'down', list.map(g => g.id))} disabled={list.indexOf(group) === list.length - 1}>
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                    <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 text-xs text-white bg-gray-800 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">Mover para baixo</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-1 text-left">
                  <span className="font-semibold">{group.name}</span>
                   {!group.active && <Badge variant="secondary">Inativo</Badge>}
                   {group.waiterOnly && <Badge variant="outline" className="text-xs">Somente garçom</Badge>}
                   <Badge variant="outline" className="text-xs">
                     {group.items.length} {group.items.length === 1 ? 'item' : 'itens'}
                   </Badge>
                   {group.minSelect > 0 || group.maxSelect > 0 ? (
                     <Badge variant="outline" className="text-xs">
                       {group.minSelect > 0 ? `mín ${group.minSelect}` : ''}{group.minSelect > 0 && group.maxSelect > 0 ? ' / ' : ''}{group.maxSelect > 0 ? `máx ${group.maxSelect}` : ''}
                     </Badge>
                   ) : null}
                   {group.layout === 'horizontal' && (
                     <Badge variant="outline" className="text-xs gap-1">
                       <LayoutGrid className="h-3 w-3" /> Visual
                     </Badge>
                   )}
                  <div className="flex gap-1">
                    {group.categoryIds.length > 0 && (
                      <Badge className="text-xs bg-primary/10 text-primary border-primary/20">
                        {group.categoryIds.length} cat.
                      </Badge>
                    )}
                    {group.productIds.length > 0 && (
                      <Badge
                        className="text-xs bg-primary/10 text-primary border-primary/20 max-w-[220px] truncate"
                        title={linkedProductNames(group).join(', ')}
                      >
                        {group.productIds.length === 1
                          ? (productNameById[group.productIds[0]] ?? '1 produto')
                          : `${group.productIds.length} produtos`}
                      </Badge>
                    )}
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3 pb-2">
                  {/* Items */}
                   {group.items.length === 0 ? (
                     <p className="text-sm text-muted-foreground">Nenhum item neste grupo.</p>
                   ) : (
                     <div className="space-y-1">
                      {(() => {
                        // Agrupa itens por seção
                        const sections: { name: string | null; items: typeof group.items }[] = [];
                        group.items.forEach(it => {
                          const sec = (it.section ?? '').trim() || null;
                          let entry = sections.find(s => s.name === sec);
                          if (!entry) { entry = { name: sec, items: [] }; sections.push(entry); }
                          entry.items.push(it);
                        });
                        // Ordem: sem seção primeiro, depois seções na ordem manual (group.sectionOrder),
                        // e por fim seções novas em ordem alfabética
                        const named = sections.filter(s => s.name !== null) as { name: string; items: typeof group.items }[];
                        const unnamed = sections.filter(s => s.name === null);
                        const orderedNamed: typeof named = [];
                        for (const n of group.sectionOrder) {
                          const found = named.find(s => s.name === n);
                          if (found && !orderedNamed.includes(found)) orderedNamed.push(found);
                        }
                        const rest = named
                          .filter(s => !orderedNamed.includes(s))
                          .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
                        const finalSections: { name: string | null; items: typeof group.items }[] = [...unnamed, ...orderedNamed, ...rest];
                        const namedSequence = [...orderedNamed, ...rest].map(s => s.name);
                        return finalSections.flatMap((sec, secIdx) => [
                          sec.name ? (
                            <div key={`sec-${sec.name}`} className="pt-2 pb-1 px-2 flex items-center justify-between border-b">
                              <span className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">{sec.name}</span>
                              <div className="flex items-center gap-0.5">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  disabled={namedSequence.indexOf(sec.name as string) === 0}
                                  onClick={() => moveSection(group.id, sec.name as string, 'up')}
                                  title="Mover seção para cima"
                                >
                                  <ChevronUp className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  disabled={namedSequence.indexOf(sec.name as string) === namedSequence.length - 1}
                                  onClick={() => moveSection(group.id, sec.name as string, 'down')}
                                  title="Mover seção para baixo"
                                >
                                  <ChevronDown className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ) : null,
                          ...sec.items.map(item => (
                         <div key={item.id} className="flex items-center justify-between py-1 px-2 rounded hover:bg-muted/50">
                          <div className="flex items-center gap-2">
                            {item.imageUrl ? (
                              <img src={item.imageUrl} alt={item.name} className="w-8 h-8 rounded object-cover flex-shrink-0" />
                            ) : null}
                            <div className="flex flex-col">
                              <span className="text-sm">{item.name}</span>
                              {item.description && (
                                <span className="text-xs text-muted-foreground leading-tight">{item.description}</span>
                              )}
                            </div>
                            {!item.active && <Badge variant="secondary" className="text-xs">Inativo</Badge>}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">R$ {item.price.toFixed(2)}</span>
                            <label className="cursor-pointer">
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  try {
                                    const path = `optional-items/${item.id}.webp`;
                                    const result = await uploadCompressedImage(supabase, 'product-images', path, file, { upsert: true });
                                    if (!result) throw new Error('Erro ao enviar imagem');
                                    await updateItem(item.id, { image_url: result.publicUrl + '?t=' + Date.now() });
                                    toast.success('Imagem atualizada!');
                                  } catch (err) {
                                    console.error(err);
                                    toast.error((err as any)?.message || 'Erro ao enviar imagem');
                                  }
                                }}
                              />
                              <ImageIcon className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground transition-colors" />
                            </label>
                             <div className="relative group">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingItem({ id: item.id, name: item.name, price: item.price.toFixed(2), active: item.active, section: item.section ?? '', description: item.description ?? '' })}>
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 text-xs text-white bg-gray-800 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">Editar opcional</span>
                            </div>
                            <div className="relative group">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteItem(item.id)}>
                                <Trash2 className="h-3 w-3 text-destructive" />
                              </Button>
                              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 text-xs text-white bg-gray-800 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">Excluir opcional</span>
                            </div>
                          </div>
                        </div>
                          ))
                        ]).filter(Boolean);
                      })()}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 pt-2 border-t">
                    <Button size="sm" variant="outline" onClick={() => { setAddItemGroupId(group.id); setIsAddItemOpen(true); }}>
                      <Plus className="h-3 w-3 mr-1" /> Item
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openAssociate(group)}>
                      <Package className="h-3 w-3 mr-1" /> Associar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingGroup({ ...group })}>
                      <Pencil className="h-3 w-3 mr-1" /> Editar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => duplicateGroup(group.id)}>
                      <Copy className="h-3 w-3 mr-1" /> Duplicar
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="outline" className="text-destructive border-destructive/30">
                          <Trash2 className="h-3 w-3 mr-1" /> Excluir
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir grupo "{group.name}"?</AlertDialogTitle>
                          <AlertDialogDescription>Isso removerá o grupo e todos os itens. Essa ação não pode ser desfeita.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteGroup(group.id)}>Excluir</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
              ))}
            </Accordion>
          );

          if (!groupByCategory) {
            return renderAccordion(filtered, 'flat');
          }

          // Buckets por categoria (ordenadas por displayOrder), + "Sem categoria" e "Vinculado apenas a produtos"
          const activeCategories = [...categories]
            .filter(c => c.active !== false)
            .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
          const activeCatIdSet = new Set(activeCategories.map(c => c.id));

          // Mapa: id do produto -> id da categoria (via nome da categoria do cadastro do produto)
          const catIdByName: Record<string, string> = {};
          activeCategories.forEach(c => { catIdByName[c.name] = c.id; });
          const productCatId = (pid: string): string | null => {
            const p = products.find(pp => pp.id === pid);
            if (!p) return null;
            const cn = (p.category ?? '').trim();
            return cn && catIdByName[cn] ? catIdByName[cn] : null;
          };
          // Para grupos vinculados só a produtos, deriva as categorias distintas
          // desses produtos. Assim conseguimos exibir o grupo dentro da categoria certa
          // (quando todos os produtos são da mesma) — cenário mais comum.
          const inferredCatIds = (g: OptionalGroup): string[] => {
            const set = new Set<string>();
            g.productIds.forEach(pid => {
              const cid = productCatId(pid);
              if (cid) set.add(cid);
            });
            return Array.from(set);
          };
          // Considera apenas os categoryIds que ainda estão ATIVOS.
          // Assim, se todas as categorias vinculadas estiverem inativas, o grupo
          // se comporta como se estivesse "vinculado só a produtos" e pode ser
          // filtrado / re-inferido normalmente.
          const activeCategoryIdsOf = (g: OptionalGroup): string[] =>
            g.categoryIds.filter(id => activeCatIdSet.has(id));

          // Um grupo só é exibido se tiver ao menos UM vínculo ativo:
          //  - categoria ativa, ou
          //  - produto cuja categoria esteja ativa, ou
          //  - totalmente sem vínculo (aparece em "Sem categoria vinculada")
          const hasVisibleLink = (g: OptionalGroup): boolean => {
            if (g.categoryIds.length === 0 && g.productIds.length === 0) return true;
            if (activeCategoryIdsOf(g).length > 0) return true;
            if (inferredCatIds(g).length > 0) return true;
            return false;
          };
          const hiddenByInactiveCount = filtered.filter(g => !hasVisibleLink(g)).length;
          const visible = filtered.filter(hasVisibleLink);

          const groupBelongsToCategory = (g: OptionalGroup, catId: string): boolean => {
            const activeLinks = activeCategoryIdsOf(g);
            if (activeLinks.includes(catId)) return true;
            // Se não há vínculo ativo por categoria mas há produtos, cai na inferência
            // pelos produtos (idem cenário original).
            if (activeLinks.length === 0 && g.productIds.length > 0) {
              const inferred = inferredCatIds(g);
              // Se o grupo está vinculado apenas a produtos, exibe dentro de
              // TODA categoria dos produtos vinculados (mesmo que sejam várias).
              // Assim "Sabores da sua Pizza" aparece tanto em "Monte sua Pizza"
              // quanto em "Pizza a la carte".
              return inferred.includes(catId);
            }
            return false;
          };

          const buckets: { key: string; title: string; count: number; items: OptionalGroup[] }[] = [];
          for (const cat of activeCategories) {
            const inCat = visible.filter(g => groupBelongsToCategory(g, cat.id));
            if (inCat.length > 0) {
              buckets.push({ key: `cat-${cat.id}`, title: cat.name, count: inCat.length, items: inCat });
            }
          }
          // Grupos vinculados só a produtos cujas categorias não foram reconhecidas
          // (produto sem categoria cadastrada). Os "compartilhados entre categorias"
          // já aparecem dentro de cada categoria dos produtos.
          const productsNoCat = visible.filter(g =>
            activeCategoryIdsOf(g).length === 0 &&
            g.productIds.length > 0 &&
            inferredCatIds(g).length === 0
          );
          if (productsNoCat.length > 0) {
            buckets.push({
              key: 'only-products',
              title: 'Vinculado apenas a produtos',
              count: productsNoCat.length,
              items: productsNoCat,
            });
          }
          const unlinked = visible.filter(g => g.categoryIds.length === 0 && g.productIds.length === 0);
          if (unlinked.length > 0) {
            buckets.push({ key: 'unlinked', title: 'Sem categoria vinculada', count: unlinked.length, items: unlinked });
          }

          return (
            <div className="space-y-6">
              {hiddenByInactiveCount > 0 && (
                <div className="rounded-md border border-amber-300/60 bg-amber-50 text-amber-900 px-3 py-2 text-xs">
                  {hiddenByInactiveCount === 1
                    ? '1 grupo está oculto porque sua categoria está inativa.'
                    : `${hiddenByInactiveCount} grupos estão ocultos porque suas categorias estão inativas.`}
                  {' '}Reative a categoria em <strong>Categorias</strong> para gerenciá-los aqui.
                </div>
              )}
              {buckets.map(b => (
                <div key={b.key} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <h3 className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-sm font-bold uppercase tracking-wide text-primary-foreground">
                      {b.title}
                    </h3>
                    <Badge variant="outline" className="text-[10px]">{b.count}</Badge>
                  </div>
                  {renderAccordion(b.items, b.key)}
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      {/* New Group Dialog */}
      <Dialog open={isNewGroupOpen} onOpenChange={setIsNewGroupOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Novo Grupo de Adicionais</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome do grupo</Label>
              <Input placeholder="Ex: Molhos, Bordas, Proteínas" value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Seleção mínima</Label>
                <Input type="number" min={0} value={newGroupMin} onChange={(e) => setNewGroupMin(parseInt(e.target.value) || 0)} />
                <p className="text-xs text-muted-foreground mt-1">0 = opcional</p>
              </div>
              <div>
                <Label>Seleção máxima</Label>
                <Input type="number" min={0} value={newGroupMax} onChange={(e) => setNewGroupMax(parseInt(e.target.value) || 0)} />
                <p className="text-xs text-muted-foreground mt-1">0 = sem limite</p>
              </div>
            </div>
            <div>
                <Label>Máx. por item</Label>
                <Input type="number" min={1} value={newGroupMaxPerItem} onChange={(e) => setNewGroupMaxPerItem(Math.max(1, parseInt(e.target.value) || 1))} />
                <p className="text-xs text-muted-foreground mt-1">Quantas vezes o mesmo adicional pode ser selecionado (1 = checkbox)</p>
            </div>

            {/* Builder de Seções + Itens */}
            <div className="border-t pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base">Seções e itens (opcional)</Label>
                  <p className="text-xs text-muted-foreground">Deixe o nome da seção em branco para um grupo simples sem subdivisões.</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setNewGroupSections(prev => [...prev, { name: '', items: [{ name: '', price: '', description: '' }] }])}
                >
                  <Plus className="h-4 w-4 mr-1" /> Seção
                </Button>
              </div>

              {newGroupSections.map((sec, si) => (
                <div key={si} className="border rounded-lg p-3 space-y-2 bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Nome da seção (ex: FRUTAS, CREMES) — opcional"
                      value={sec.name}
                      onChange={(e) => setNewGroupSections(prev => prev.map((s, i) => i === si ? { ...s, name: e.target.value } : s))}
                      className="flex-1"
                    />
                    {newGroupSections.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setNewGroupSections(prev => prev.filter((_, i) => i !== si))}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2 pl-2">
                    {sec.items.map((item, ii) => (
                      <div key={ii} className="space-y-1 border-b border-muted/60 pb-2 last:border-0">
                        <div className="flex items-center gap-2">
                        <Input
                          placeholder="Nome do item"
                          value={item.name}
                          onChange={(e) => setNewGroupSections(prev => prev.map((s, i) => i === si
                            ? { ...s, items: s.items.map((it, j) => j === ii ? { ...it, name: e.target.value } : it) }
                            : s
                          ))}
                          className="flex-1 h-9"
                        />
                        <Input
                          type="number"
                          step="0.01"
                          min={0}
                          placeholder="0,00"
                          value={item.price}
                          onChange={(e) => setNewGroupSections(prev => prev.map((s, i) => i === si
                            ? { ...s, items: s.items.map((it, j) => j === ii ? { ...it, price: e.target.value } : it) }
                            : s
                          ))}
                          className="w-24 h-9"
                        />
                        {sec.items.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9"
                            onClick={() => setNewGroupSections(prev => prev.map((s, i) => i === si
                              ? { ...s, items: s.items.filter((_, j) => j !== ii) }
                              : s
                            ))}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                        </div>
                        <Input
                          placeholder="Descrição (opcional — ex: Camarão refogado, catupiry, mussarela, orégano)"
                          value={item.description}
                          onChange={(e) => setNewGroupSections(prev => prev.map((s, i) => i === si
                            ? { ...s, items: s.items.map((it, j) => j === ii ? { ...it, description: e.target.value } : it) }
                            : s
                          ))}
                          className="h-8 text-xs"
                        />
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setNewGroupSections(prev => prev.map((s, i) => i === si
                        ? { ...s, items: [...s.items, { name: '', price: '', description: '' }] }
                        : s
                      ))}
                    >
                      <Plus className="h-3 w-3 mr-1" /> Adicionar item
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <Button onClick={handleCreateGroup} className="w-full">Criar Grupo</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Group Dialog */}
      <Dialog open={!!editingGroup} onOpenChange={() => setEditingGroup(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar Grupo</DialogTitle></DialogHeader>
          {editingGroup && (
            <div className="space-y-4">
              <div>
                <Label>Nome</Label>
                <Input value={editingGroup.name} onChange={(e) => setEditingGroup({ ...editingGroup, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Seleção mínima</Label>
                  <Input type="number" min={0} value={editingGroup.minSelect} onChange={(e) => setEditingGroup({ ...editingGroup, minSelect: parseInt(e.target.value) || 0 })} />
                </div>
                <div>
                  <Label>Seleção máxima</Label>
                  <Input type="number" min={0} value={editingGroup.maxSelect} onChange={(e) => setEditingGroup({ ...editingGroup, maxSelect: parseInt(e.target.value) || 0 })} />
                </div>
              </div>
              <div>
                  <Label>Máx. por item</Label>
                  <Input type="number" min={1} value={editingGroup.maxQuantityPerItem ?? 1} onChange={(e) => setEditingGroup({ ...editingGroup, maxQuantityPerItem: Math.max(1, parseInt(e.target.value) || 1) })} />
                  <p className="text-xs text-muted-foreground mt-1">Quantas vezes o mesmo adicional pode ser selecionado (1 = checkbox)</p>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={editingGroup.active} onCheckedChange={(v) => setEditingGroup({ ...editingGroup, active: v })} />
                <Label>Ativo</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={editingGroup.waiterOnly ?? false} onCheckedChange={(v) => setEditingGroup({ ...editingGroup, waiterOnly: v })} />
                <Label>Somente garçom</Label>
                <p className="text-xs text-muted-foreground">{profileText('Este grupo não aparecerá no cardápio online nem no pedido express')}</p>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">{profileText('Layout no cardápio')}</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={editingGroup.layout === 'vertical' ? 'default' : 'outline'}
                    size="sm"
                    className="flex-1 gap-2"
                    onClick={() => setEditingGroup({ ...editingGroup, layout: 'vertical' })}
                  >
                    <LayoutList className="h-4 w-4" /> Lista
                  </Button>
                  <Button
                    type="button"
                    variant={editingGroup.layout === 'horizontal' ? 'default' : 'outline'}
                    size="sm"
                    className="flex-1 gap-2"
                    onClick={() => setEditingGroup({ ...editingGroup, layout: 'horizontal' })}
                  >
                    <LayoutGrid className="h-4 w-4" /> Visual (cards)
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {editingGroup.layout === 'horizontal' 
                    ? 'Exibe itens em cards horizontais com imagens grandes. Ideal para sabores com fotos.'
                    : 'Layout padrão em lista vertical com checkboxes.'}
                </p>
              </div>
              <Button onClick={handleUpdateGroup} className="w-full">Salvar</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Item Dialog */}
      <Dialog open={isAddItemOpen} onOpenChange={(v) => { setIsAddItemOpen(v); if (!v) setAddItemGroupId(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adicionar Item</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input placeholder="Ex: Cheddar, Bacon, Catupiry" value={newItemName} onChange={(e) => setNewItemName(e.target.value)} />
            </div>
            <div>
              <Label>Preço (R$)</Label>
              <Input type="number" step="0.01" placeholder="0.00" value={newItemPrice} onChange={(e) => setNewItemPrice(e.target.value)} />
            </div>
            <div>
              <Label>Descrição (opcional)</Label>
              <Input
                placeholder="Ex: Camarão refogado, catupiry, mussarela e orégano"
                value={newItemDescription}
                onChange={(e) => setNewItemDescription(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">Use para sabores/itens que precisam mostrar os ingredientes (ex.: pizzaria).</p>
            </div>
            <div>
              <Label>Seção (opcional)</Label>
              <Input
                placeholder="Ex: FRUTAS, CREMES, COBERTURAS"
                value={newItemSection}
                onChange={(e) => setNewItemSection(e.target.value)}
                list={addItemGroupId ? `sections-${addItemGroupId}` : undefined}
              />
              {addItemGroupId && (
                <datalist id={`sections-${addItemGroupId}`}>
                  {Array.from(new Set(
                    (groups.find(g => g.id === addItemGroupId)?.items || [])
                      .map(i => (i.section ?? '').trim())
                      .filter(s => s.length > 0)
                  )).map(s => <option key={s} value={s} />)}
                </datalist>
              )}
              <p className="text-xs text-muted-foreground mt-1">Use para sub-dividir o grupo. Deixe vazio para itens sem seção.</p>
            </div>
            <Button onClick={handleAddItem} className="w-full">Adicionar</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Associate Dialog */}
      <Dialog open={isAssociateOpen} onOpenChange={(v) => { setIsAssociateOpen(v); if (!v) setAssociatingGroup(null); }}>
        <DialogContent className="max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
          <DialogHeader><DialogTitle>Associar "{associatingGroup?.name}"</DialogTitle></DialogHeader>
          <div className="flex-1 overflow-y-auto -mx-6 px-6">
            <div className="space-y-6 pb-2">
              {/* Categories */}
              <div>
                <Label className="text-sm font-semibold mb-2 block">Categorias de produtos</Label>
                <p className="text-xs text-muted-foreground mb-3">Todos os produtos dessas categorias terão este grupo de adicionais.</p>
                <div className="space-y-2">
                  {categories.map(cat => (
                    <label key={cat.id} className="flex items-center gap-2 cursor-pointer">
                      <Checkbox checked={selectedCatIds.includes(cat.id)} onCheckedChange={() => toggleCatId(cat.id)} />
                      <span className="text-sm">{cat.name}</span>
                    </label>
                  ))}
                  {categories.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma categoria cadastrada.</p>}
                </div>
              </div>

              {/* Individual products */}
              <div>
                <Label className="text-sm font-semibold mb-2 block">Produtos individuais</Label>
                <p className="text-xs text-muted-foreground mb-3">Associe a produtos específicos além das categorias.</p>
                <div className="space-y-3">
                  {Object.entries(productsByCategory).map(([catName, prods]) => (
                    <div key={catName}>
                      <p className="text-xs font-medium text-muted-foreground mb-1">{catName}</p>
                      <div className="space-y-2 ml-2">
                        {prods.map(p => {
                          const isSelected = selectedProdIds.includes(p.id);
                          const override = prodOverrides[p.id] || { min: null, max: null };
                          return (
                            <div key={p.id} className="space-y-1">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <Checkbox checked={isSelected} onCheckedChange={() => toggleProdId(p.id)} />
                                <span className="text-sm">{p.name}</span>
                              </label>
                              {isSelected && (
                                <div className="flex items-center gap-2 ml-6 text-xs">
                                  <span className="text-muted-foreground whitespace-nowrap">Mín:</span>
                                  <Input
                                    type="number"
                                    min={0}
                                    placeholder={String(associatingGroup?.minSelect ?? 0)}
                                    value={override.min ?? ''}
                                    onChange={(e) => {
                                      const val = e.target.value === '' ? null : parseInt(e.target.value);
                                      setProdOverrides(prev => ({ ...prev, [p.id]: { ...prev[p.id] || { min: null, max: null }, min: val } }));
                                    }}
                                    className="h-7 w-16 text-xs"
                                  />
                                  <span className="text-muted-foreground whitespace-nowrap">Máx:</span>
                                  <Input
                                    type="number"
                                    min={0}
                                    placeholder={String(associatingGroup?.maxSelect ?? 0)}
                                    value={override.max ?? ''}
                                    onChange={(e) => {
                                      const val = e.target.value === '' ? null : parseInt(e.target.value);
                                      setProdOverrides(prev => ({ ...prev, [p.id]: { ...prev[p.id] || { min: null, max: null }, max: val } }));
                                    }}
                                    className="h-7 w-16 text-xs"
                                  />
                                  <span className="text-muted-foreground text-[10px]">(vazio = padrão do grupo)</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  {products.length === 0 && <p className="text-sm text-muted-foreground">Nenhum produto cadastrado.</p>}
                </div>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t flex-shrink-0">
            <Button onClick={handleSaveAssociations} className="w-full">Salvar Associações</Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Edit Item Dialog */}
      <Dialog open={!!editingItem} onOpenChange={() => setEditingItem(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar Item</DialogTitle></DialogHeader>
          {editingItem && (
            <div className="space-y-4">
              <div>
                <Label>Nome</Label>
                <Input value={editingItem.name} onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })} />
              </div>
              <div>
                <Label>Preço (R$)</Label>
                <Input type="number" min={0} step="0.01" value={editingItem.price} onChange={(e) => setEditingItem({ ...editingItem, price: e.target.value })} />
              </div>
              <div>
                <Label>Descrição (opcional)</Label>
                <Input
                  placeholder="Ex: Camarão refogado, catupiry, mussarela e orégano"
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                />
                <p className="text-xs text-muted-foreground mt-1">{profileText('Aparece como subtítulo do item no cardápio.')}</p>
              </div>
              <div>
                <Label>Seção (opcional)</Label>
                <Input
                  placeholder="Ex: FRUTAS, CREMES, COBERTURAS"
                  value={editingItem.section}
                  onChange={(e) => setEditingItem({ ...editingItem, section: e.target.value })}
                />
                <p className="text-xs text-muted-foreground mt-1">Itens com a mesma seção aparecem agrupados sob um subtítulo.</p>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={editingItem.active} onCheckedChange={(v) => setEditingItem({ ...editingItem, active: v })} />
                <Label>Ativo</Label>
              </div>
              <Button onClick={handleEditItem} className="w-full">Salvar</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
