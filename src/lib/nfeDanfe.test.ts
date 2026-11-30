import { describe, expect, it } from 'vitest';
import { nfeDanfeHtml, nfeDanfeSaveName } from './nfeDanfe';

describe('NF-e PDF save name', () => {
  it('includes the official number and recipient name', () => {
    expect(nfeDanfeSaveName('2', 'OAB SUBSECAO DE GUAPORE')).toBe('NF-e 000000002 - OAB SUBSECAO DE GUAPORE');
  });
  it('removes characters forbidden in Windows file names', () => {
    expect(nfeDanfeSaveName('10', 'Cliente / Loja: "A"\\B?*<>|')).toBe('NF-e 000000010 - Cliente Loja A B');
  });
  it('does not invent a fiscal number when it is missing', () => {
    expect(nfeDanfeSaveName('', '')).toBe('NF-e sem número - Consumidor');
  });
});

describe('NF-e draft fiscal safety', () => {
  it('preview never uses persisted key or authorization protocol', () => {
    const key = '43261120846140000192550010000069121913666580';
    const html = nfeDanfeHtml({}, { chave_acesso: key, protocolo: '243260468959293' });
    expect(html.replace(/\s/g, '')).not.toContain(key);
    expect(html).not.toContain('243260468959293');
  });
  it('does not infer ICMS base or value from draft aliquots', () => {
    const html = nfeDanfeHtml({}, { itens: [{ quantidade: 1, valor_unitario: 100, icms_aliquot: 18, descricao: 'Produto' }], valor_total: 100 });
    expect(html).not.toContain('18,00</div>');
    expect(html).toContain('100,00');
  });
});

describe('NF-e DANFE logo', () => {
  it('draws the store logo in the issuer box', () => {
    const html = nfeDanfeHtml({ logo_url: 'https://cdn.exemplo.com/logo.png' }, {});
    expect(html).toContain('<img class="nf55-logo" src="https://cdn.exemplo.com/logo.png"');
  });
  it('keeps the issuer box text-only without a usable logo', () => {
    expect(nfeDanfeHtml({}, {})).not.toContain('<img');
    expect(nfeDanfeHtml({ logo_url: 'javascript:alert(1)' }, {})).not.toContain('<img');
  });
});
