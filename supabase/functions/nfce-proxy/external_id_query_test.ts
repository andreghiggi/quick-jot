import { nfceExternalIdQueryUrl } from '../_shared/fiscal-api-url.ts'

for (const externalId of ['FCX-venda-ruiva', 'CARD-venda-bon-appetit']) {
  Deno.test(`${externalId}: consulta usa filtro na coleção, sem /consultar`, () => {
    const url = nfceExternalIdQueryUrl('https://fiscal.example/functions/v1/nfce-api', externalId)
    if (url !== `https://fiscal.example/functions/v1/nfce-api?external_id=${externalId}`) {
      throw new Error(`Rota de consulta incorreta: ${url}`)
    }
  })
}

Deno.test('consulta normaliza base /emitir e preserva external_id com caracteres especiais', () => {
  const externalId = 'FCX-a/b?c&d=é'
  const url = new URL(nfceExternalIdQueryUrl('https://fiscal.example/nfce-api/emitir/', externalId))
  if (url.pathname !== '/nfce-api' || url.searchParams.get('external_id') !== externalId) {
    throw new Error('Base ou identidade da venda alterada')
  }
})