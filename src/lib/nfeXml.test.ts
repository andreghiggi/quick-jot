import { describe, expect, it, vi } from 'vitest';
import { downloadNfeXml, nfeXmlFileName, nfeXmlFromResponse } from './nfeXml';

const key = '43261120846140000192550010000069121913666580';

describe('NF-e XML download', () => {
  it('names the file by the access key', () => {
    expect(nfeXmlFileName({ chave_acesso: key, numero: '6912' })).toBe(`${key}-nfe.xml`);
  });
  it('takes the key from the XML when the record has none', () => {
    expect(nfeXmlFileName({ chave_acesso: null, numero: null }, `<NFe><infNFe Id="NFe${key}"></infNFe></NFe>`)).toBe(`${key}-nfe.xml`);
  });
  it('falls back to the note number', () => {
    expect(nfeXmlFileName({ chave_acesso: null, numero: '000000010' })).toBe('NFe-000000010.xml');
  });
  it('accepts only XML documents from the fiscal answer', () => {
    expect(nfeXmlFromResponse({ xml: '<nfeProc/>' })).toBe('<nfeProc/>');
    expect(nfeXmlFromResponse({ data: { xml_content: '<nfeProc/>' } })).toBe('<nfeProc/>');
    expect(nfeXmlFromResponse({ error: 'XML autorizado não disponível.' })).toBeNull();
    expect(nfeXmlFromResponse({ xml: 'não é xml' })).toBeNull();
  });
  it('downloads the XML unchanged under the given name', async () => {
    let saved: Blob | null = null;
    const anchor: any = { style: {}, click: vi.fn(), remove: vi.fn() };
    vi.stubGlobal('document', { createElement: () => anchor, body: { appendChild: vi.fn() } });
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b: any) => { saved = b; return 'blob:x'; });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const xml = '<?xml version="1.0" encoding="UTF-8"?><nfeProc>ação</nfeProc>';
    downloadNfeXml(xml, 'nota.xml');
    expect(anchor.click).toHaveBeenCalledTimes(1);
    expect(anchor.download).toBe('nota.xml');
    expect(await saved!.text()).toBe(xml);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
});
