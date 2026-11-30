/** Reads the signed XML out of the fiscal service answer; null when it is not an XML document. */
export function nfeXmlFromResponse(data: any): string | null {
  const result = data?.data || data;
  const xml = typeof result === 'string' ? result : result?.xml_content || result?.xml || result?.xml_retorno;
  return typeof xml === 'string' && xml.trim().startsWith('<') ? xml : null;
}

/** Standard name: access key + "-nfe.xml"; falls back to the note number. */
export function nfeXmlFileName(note: { chave_acesso?: string | null; numero?: string | null; serie?: string | null }, xml = ''): string {
  const fromXml = xml.match(/\bId="NFe(\d{44})"/)?.[1] || '';
  const key = String(note.chave_acesso || '').replace(/\D/g, '');
  const chosen = key.length === 44 ? key : fromXml;
  if (chosen) return `${chosen}-nfe.xml`;
  const numero = String(note.numero || '').replace(/\D/g, '');
  return numero ? `NFe-${numero}.xml` : 'NFe.xml';
}

/** Saves the XML exactly as received, without reformatting, so the signature stays valid. */
export function downloadNfeXml(xml: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([xml], { type: 'application/xml;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = fileName; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
