# Roadmap — Retomada ComandaTech

## Multi-impressoras — liberação por configuração (16/12)
- [x] Generalizar consulta pública segura no Cardápio Online e Mesa QR, respeitando empresa e opção ativa, sem alterar Garçom/Express, impressão manual ou programa.
- [x] Sem estações, usar impressora principal; em erro de leitura, informar falha sem desviar documentos silenciosamente. QR salva o pedido e avisa o cliente se a preparação da comanda falhar.
- [x] 500 testes passaram; navegador verificou consulta real sem login de empresas distintas (modo desativado na base histórica) e, com respostas controladas, divisão/recibo em outra loja, ausência de estações e falha sem desvio. Consulta aplicada na Lovable Cloud e espelho VPS preparado; nenhum pedido ou impressão real criado.
- [ ] Implantar banco e código na VPS e validar impressão física — depende de aprovação Production e equipamentos da loja.

## Bon Appetit — somente Cardápio Online (16/12, segunda correção)
- [x] Isolar leitor público do roteamento em uma consulta somente de metadados da Bon Appetit; preservar estações, regra do recibo, Garçom, Express, programa e impressão manual.
- [x] 18 testes direcionados e 494 testes do sistema passaram; navegador confirmou consulta real sem login (outra empresa negada) e, com respostas controladas, divisão cozinha/balcão, recibo e falha sem desvio silencioso. Compilação OK; espelho final idêntico à migração aplicada. Nenhum pedido ou impressão real criado.
- [ ] Implantar consulta e código na VPS e validar pedido legítimo — depende de aprovação manual Production e impressoras da loja; causa específica da VPS ainda não confirmada.

## Bon Appetit — acesso do cardápio às impressoras (16/12)
- [x] Preparar e aplicar permissão de leitura de estações limitada à Bon Appetit, com espelho idempotente para VPS; sem alterar programa, recibos ou cobrança.
- [x] Permissão confirmada por consulta na Lovable Cloud; sete testes de roteamento/acesso passaram, compilação OK e espelho idêntico à alteração aplicada (base histórica; não confirma incidente da VPS).
- [ ] Aplicar na VPS e confirmar pedido legítimo nas impressoras — depende de autorização Production e acesso à loja. Diagnóstico anterior de RLS não confirmado na VPS; Lovable Cloud já tem leitura pública e não tem estações da Bon Appetit.

## Impressão — nomenclaturas e seleção (16/12)
- [x] Renomear para Impressora única / Multi-impressoras e remover Padrão do seletor de Categorias, sem alterar roteamento ou programa de impressão.
- [x] Navegador confirmou novos nomes, somente estações cadastradas, seleção persistida após recarregar e modo único preservado, com dados simulados; nove testes de regressão passaram.
- [ ] Disponibilizar na VPS — depende de autorização e aprovação manual em Production.

## Impressão — correções de configuração (16/12)
- [x] Corrigir a avaliação do papel Admin Master no layout e orientar Categorias/Subcategorias quando faltarem estações no modo 2 impressoras.
- [x] Nove testes passaram; navegador confirmou layout exclusivo do Admin Master, avisos sem estações, seletores com estação e ausência dos recursos em 1 impressora, com respostas controladas e sem alterar lojas reais.
- [ ] Disponibilizar na VPS — depende de autorização e aprovação manual em Production.

## Impressão — 1 impressora / 2 impressoras (15/12)
- [x] Escolha em Configurações → Impressão (1 impressora por padrão); estações e seletores de Categorias/Subcategorias só aparecem com 2 impressoras.
- [x] Divisão do pedido por subcategoria → categoria → impressora principal no Cardápio, Mesa QR, Pedido Express, Garçom e PDV V2; programa de impressão inalterado.
- [x] Banco: impressora da subcategoria, leitura do vínculo pelo cardápio público, escrita restrita à loja; espelho em `deploy/sql/20261215010000_two_printers_auto.sql`. Lojas que já têm estações ficam em 2 impressoras.
- [ ] Publicar, aplicar o banco e a função `mesa-public` na VPS — depende de autorização e da aprovação manual em Production.
- [ ] Teste com duas impressoras físicas numa loja — depende do deploy e de uma loja com as duas impressoras instaladas no Windows.
- [ ] Reimpressão ao editar pedido (tela de edição) ainda sai em um único papel na impressora principal.

## Pedidos — atualização automática (13/12)
- [x] Consulta de segurança a cada 15s independentemente do canal, mantendo escopo da empresa, serialização e estabilidade da tela; atualização ao retornar o foco.
- [x] 474 testes passaram (6 novos); compilação OK; hook real no navegador recebeu pedidos sem eventos/F5 e sincronizou no foco com respostas controladas, sem gravações reais.
- [ ] Confirmar operação no notebook do Rei do Açaí — depende de deploy autorizado na VPS e conferência na loja; causa local não confirmada.

## NFC-e — consulta Fiscal Flow por external_id (11/12)
- [x] Remover /consultar da reconciliação no proxy e na sincronização automática; filtro external_id compartilhado, sem alterar cobrança, XML, timeout ou cron.
- [x] 3 testes de rota FCX/CARD e codificação, 4 testes fiscais e 468 testes do sistema passaram; compilação OK, sem chamar emissão/cobrança.
- [ ] Implantar na VPS e conferir pendências reais — depende do deploy autorizado em Production; sem emissão de teste ou alteração manual de registros.

## NFC-e PinPDV — XML após aprovação (11/12)
- [x] Tradução fiscal compartilhada: credenciadora explícita/Fiserv-Bin oficial, bandeiras compostas e PIX sem grupo card; nenhum CNPJ de Multiplus ou fallback de credenciadora inventado.
- [x] Preservar pagamentos aprovados nas observações da venda, sem alterar cobrança nem criar tabela; Lista e recuperação de órfãs usam a mesma leitura segura e external_id FCX da venda.
- [x] Tradução/recuperação e regressões verificadas: 468 testes do sistema e 4 testes Deno passaram; tela real isolada mostrou o motivo e liberou após 45s com respostas simuladas, sem cobrança/emissão. Compilação OK.
- [x] Sicredi no PinPDV disponível para todas as lojas: fallback fiscal quando a credenciadora está ausente/é apenas Multiplus; preserva CNPJ explícito e outras redes identificadas. Ruiva e Terra Viva não usam exclusividade.
- [x] Clover/First Data e futuros rótulos de integrador no PinPDV usam o fallback Sicredi; CNPJ explícito e credenciadoras reconhecidas continuam prioritários, sem fallback no PinPad e sem alterar cobrança.
- [ ] Validação real da falha na VPS e implantação: depende de autorização Production, acesso à loja e emissão legítima; nenhum deploy nesta rodada.
- Timeout SEFAZ de 35 segundos, estratégia de contingência e motor PinPDV/PinPad intactos.


## NFC-e — tela presa em "Consultando" após a cobrança (10/12)
- [x] Frente de Caixa: tela libera quando a emissão falha sem nota registrada e ao fim de 45 s de espera; nota sem retorno é localizada pela venda (só leitura, sem reemitir). Mesma localização no PDV V2 / Pedido Express.
- [x] Erro "non-2xx" passa a mostrar o motivo real devolvido pelo serviço fiscal.
- [ ] Causa da demora/erro na emissão com PinPDV — não confirmada: os registros da produção (VPS) não são acessíveis daqui; depende do motivo que a tela mostrar após o deploy.
- [ ] Publicar — depende de autorização e da aprovação manual em Production.

## Perfil Varejo — Gestão Inteligente (02/12)
- [x] Tipo de negócio (Food / Floricultura / Varejo) no cadastro de lojas do Admin e da Revenda e na tela de Módulos, gravado no banco em uma única ação restrita a Super Admin e revenda dona da loja.
- [x] Varejo: Frente de Caixa nativo, link `/varejo`, login/título/ícone/cores próprios desde o primeiro quadro, `/` abre no Frente de Caixa e menus sem itens de restaurante.
- [x] Banco: Varejo e Floricultura não coexistem; Frente de Caixa não desliga no Varejo. Espelho para a VPS em `deploy/sql/20261202010000_varejo_profile_auto.sql`.
- [x] Conferido no navegador com loja de teste (já apagada): troca de tipo pela Revenda, login pelo link, F5, `/`, menu e 17 rotas; restaurante e floricultura inalterados no login.
- [ ] "Acessar como esta loja" pela Revenda — a conta de revenda sem papel de Super Admin recebe "Permissão negada" (comportamento anterior, não alterado); conferência feita como dono da loja.
- [ ] Criar loja Varejo pelo formulário (Admin/Revenda) de ponta a ponta — não executado para não criar login e cobrança reais; a gravação do tipo usa a mesma ação conferida na tela de Módulos.
- [ ] Publicar e aplicar o banco na VPS — depende de autorização e da aprovação manual em Production.
- [ ] Próximas etapas: produto com grade (só Varejo, marcado no cadastro do produto) e módulo de Etiquetas.

## NF-e — quadro vazio de duplicatas (01/12)
- [x] Ocultar Fatura / Duplicata sem duplicatas na origem, mantendo parcelas existentes e XML intacto.
- [x] 13 testes aprovados e renderização digital com/sem duplicatas conferida; build OK, sem emissão nem publicação.

## NF-e — padronização da listagem e DANFE (01/12)
- [x] Padronizar tabela e indicadores com o Monitor, preservando ações e filtros existentes.
- [x] Compartilhar logo e telefone nas duas impressões, priorizando telefone do XML e sem alterar documento fiscal.
- [x] 16 testes aprovados, build OK e telefone conferido no DANFE digital; sem emissão fiscal ou publicação.
- [ ] Conferir impressão pela nota real nas duas telas — sessão autorizada está sem empresa vinculada; acesso real à nota e impressão física indisponíveis.

## Logotipo da empresa — documentos fiscais (30/11)
- [x] Campo em Configurações → Geral com envio, substituição e remoção da logo, usando o cadastro existente consumido por NF-e/NFC-e, sem alterar emissão ou impressão de outras lojas.
- [x] 368 testes aprovados; envio, prévia após F5 e remoção conferidos no computador/celular com persistência simulada; build OK, nenhuma emissão ou publicação.
- [ ] Validar salvamento e impressão reais na loja — sessão autorizada não tem empresa vinculada; não foi possível confirmar upload real nem impressão física.
- [ ] Expandir logo a todas as reimpressões NFC-e e conferir bobinas 58/80mm — Monitor atualmente imprime sem opções da empresa; expansão depende de piloto por loja, preservando regra de impressão isolada.
- [ ] Personalizar logo na NFS-e — PDF fornecido pronto pelo serviço fiscal; contrato de personalização não confirmado, não alterar documento oficial nem inventar parâmetro.

## NF-e — prioridade fiscal do cadastro (30/11)
- [x] Compartilhar prioridade produto → regra para NCM/CEST/CFOP na inclusão e duplicação, mantendo enquadramento/alíquotas na regra, preços originais e NFC-e intacta.
- [x] 362 testes aprovados e inclusão/duplicação conferidas na tela com dados controlados: NCM/CFOP do produto, enquadramento da regra e preço original preservado; sem emissão fiscal ou publicação.
- [ ] Conferir com cadastro real da loja — depende de acesso autorizado ao contexto da empresa; validação desta rodada usou dados controlados.

## NF-e — número oficial ausente (30/11)
- [x] Exibir e pesquisar número oficial pela chave quando ausente; salvar o mesmo fallback no retorno da emissão e webhook, sem retransmissão.
- [x] Preparar correção idempotente dos números ausentes nas autorizadas/canceladas, com espelho automático para VPS.
- [x] 355 testes aprovados; correção SQL aplicada duas vezes em base descartável (3 números corrigidos, 0 na repetição, identidade preservada). Monitor/detalhes/listagem, busca e F5 conferidos com dados controlados.
- [ ] Conferir número da NF-e real — sessão autenticada disponível está sem empresa; exige acesso autorizado à loja. Nenhuma emissão para testar.
- [ ] Aplicar correção dos registros antigos na VPS — depende de implantação autorizada; nenhum acesso direto disponível nesta sessão.

## Correção de gravação dos itens — autorizada (24/11)
- [x] Mapear somente campos persistidos na criação dos itens e limpar rascunhos antigos no envio, mantendo IDs, valores, vínculos e regras TEF.
- [x] 32 testes de regressão aprovados: campos auxiliares descartados, rascunho antigo carregado do cache e retomado pelo botão, falha parcial com IDs preservados e regressões Express/Venda Rápida; build OK. Sem cobrança, emissão real ou publicação.
- [ ] Conferir tentativa pendente real da Bon Appetit — depende de implantação autorizada na VPS e acesso ao navegador da loja.

## Cobrança e finalização — pacote autorizado (24/11)
- [x] Fechar mesas quitadas (várias formas, pessoas e itens) antes de aguardar NFC-e/impressão; manter saldos pendentes abertos, confirmar outras comandas antes de liberar mesa e retomar venda/baixas incertas sem recobrança.
- [x] Venda Rápida: encaminhar somente integrações TEF cadastradas à cobrança, reutilizar aprovação e finalizar carrinho antes do retorno fiscal.
- [x] Pedido Express: registrar cobrança TEF direta no caixa e emitir NFC-e sem depender do diálogo de finalização.
- [x] Frente de Caixa: substituir aviso fictício por impressão real não fiscal, isolada na Lancheria da I9 (piloto escolhido).
- [x] Regressões dos handlers reais e helpers; Venda Rápida real conferida no computador/celular com serviços simulados, sem cobranças, notas ou impressão física. Sessão disponível é de revendedor e não acessa checkout real da loja. Sem publicar.
- [ ] Validar cobrança e impressão físicas na VPS — depende de implantação autorizada e equipamentos da loja.

## Controle rápido de loja aberta/fechada (24/11)
- [x] Controle abaixo do nome no PDV e no cabeçalho da dashboard, por loja, sem alterar caixa ou horários semanais; retorno no dia seguinte confirmado pelo usuário.
- [x] Estado excepcional compartilhado no catálogo/cardápio, QR de mesa e saudação WhatsApp; fechamento bloqueia novos pedidos, mantendo os existentes.
- [x] 52 testes de helpers/regressão e handlers WhatsApp/QR passaram; componente real com persistência isolada validado no computador/celular, sem publicar ou alterar lojas reais.
- [ ] Validar operação na VPS após implantação autorizada — depende de autorização de deploy.

## Floricultura — mensagens e remessas (24/11)
- [x] Saudação e fora do horário conforme agendamento efetivamente permitido no catálogo, exclusivamente pelo perfil ativo; templates florais separados dos restaurantes.
- [x] Persistir etapas pelos destinos já salvos/data/turno; retirada pronta não equivale a retirada concluída; próxima entrega segue visível na agenda.
- [x] Ações por remessa e mensagens somente ao comprador; conclusão após todas as entregas/retiradas, com o short_code do painel.
- [x] Travas atômicas, falhas visíveis, timeout incerto exige conferência e prevenção de repetição sem bloquear status pelo cooldown de saudação.
- [x] Duas migrações de desenvolvimento aplicadas/verificadas e espelhos automáticos VPS; 58 testes puros, concorrência SQL e handlers isolados passaram; layout conferido desktop/mobile com dados controlados. Sem publicar ou enviar mensagens reais.
- [ ] Validar entrega real na loja após implantação autorizada — depende de autorização e operação real.

## WhatsApp — correções autorizadas (22/11)
- [x] Impedir reinício automático de sessões open/connecting, inclusive com prazo vencido ou evento close antigo; manter reinício manual e recuperação de close com travas existentes, rechecando estado antes/depois da trava.
- [x] Resolver remetente @lid pelo remoteJidAlt para envio, histórico e cooldown; nunca tratar LID como telefone.
- [x] Validar regras e handlers isolados: 54 testes unitários e handlers de saudação/cron passaram; build OK, sem mensagens reais, reinícios ou publicação.
- [ ] Confirmar saudação real na VPS — depende da implantação das funções e de mensagem real; nenhuma loja foi reiniciada nesta rodada.

## WhatsApp — pacote de recuperação aprovado (21/11)
- [x] Reciclagem a cada 4h escalonada originalmente implementada; substituída pela proteção de sessões conectadas aprovada em 22/11.
- [x] Recuperação em connection.update autenticado, com trava compartilhada, duas tentativas e bloqueio após logout/falha; reinícios simultâneos entre lojas impedidos.
- [x] Extrair mensagens temporárias e legendas; cooldown 2h, tolerância de atraso 4h e palavras atuais preservadas.
- [x] Exibir falhas de recuperação e necessidade de verificar QR sem afirmar recepção só pelo estado open.
- [x] Migração aplicada na base de desenvolvimento e preparada para VPS; cron autenticado via deploy de functions, bloqueado antes da migração; testes unitários, handler simulado e SQL em banco descartável, sem publicação.
- [ ] Validar recebimento e saudação reais após implantação na VPS — depende de deploy autorizado e mensagem real.

## Frente de Caixa — NFC-e obrigatória com TEF
- [x] Ocultar pré-venda com TEF alocado e forçar fiscal no checkout/atalho e no registro da venda; 10 testes aprovados, build OK, sem alterar motor TEF, vendas existentes ou emitir notas.
- [ ] Validar checkout autenticado da loja — sessão disponível é de revendedor e redireciona Frente de Caixa para Home; sem cobrança real ou transmissão fiscal e sem publicação.

## NF-e modelo 55 — ajustes autorizados
- [x] Adicionar edição/exclusão protegidas das rejeitadas, duplicação, menu das autorizadas e cancelamento confirmado; 36 testes aprovados, sem emissão/evento fiscal real. Reabertura preserva snapshot e external_id; exclusão não permite chave/protocolo.
- [ ] Habilitar envio de e-mail e CC-e — bloqueado: endpoints/contrato do serviço fiscal não documentados ou acessíveis; opções exibem indisponibilidade, sem simular envio.
- [ ] Validar edição e ações com documentos reais da loja — bloqueado: sessão de revendedor retorna “Permissão negada” ao acessar Cozinha da Ruiva; não emitir testes.
- [x] Preparar espelho SQL da exclusão segura para deploy automático na VPS (pipeline inclui apenas novos arquivos *_auto.sql); implantação não disparada.
- [x] Corrigir código do produto no formulário e proxy NF-e (`codigo`/`cProd`), com fallback código → GTIN → identificador cadastrado e compatibilidade com rascunhos; 31 testes aprovados e produto real selecionado/visualizado na Cozinha da Ruiva, sem transmissão fiscal, gravação ou publicação.
- [x] Resolver IBGE por CEP ao selecionar cliente/reabrir rascunho, impedir transmissão com campos inválidos e exibir pendências e detalhes fiscais; 24 testes aprovados e painel/CEP real verificados no navegador, sem emissão nem publicação.
- [ ] Confirmar fluxo com cliente e produto reais na Cozinha da Ruiva após implantação — sessão de revendedor disponível não assumiu contexto da loja; transmissão fiscal não realizada.
- [x] Remover troco e preencher automaticamente total/saldo nas formas de pagamento, sem alterar NFC-e/TEF.
- [x] Exibir motivo real das falhas de transmissão, preservando erros de acesso; resposta HTTP 422 simulada mostrou o motivo, sem transmissão fiscal.
- [x] Implementar estrutura A4 da referência no espelho DANFE, mantendo pré-visualização sem chave/protocolo inventados; renderer XML autorizado em piloto Cozinha da Ruiva.
- [x] Validar seleção de produto real da Cozinha da Ruiva, total automático R$3,20 e pré-visualização no navegador; sem emitir notas ou publicar.
- [ ] Validar impressão física e XML autorizado da NF-e no piloto; requer documento autorizado disponível e implantação autorizada na VPS. Igualdade exata ao PDF ainda não confirmada.

## Cupom NFC-e — Cozinha da Ruiva
- [x] Corrigir leitura do XML persistido (`xml_content`, com fallback legado `xml_retorno`); 11 testes aprovados e cupom conferido no navegador com XML simulado R$10 dinheiro + R$5 PIX, sem emitir notas ou publicar.
- [x] Exibir pagamentos do XML com fallback ao payload e troco, somente no piloto Cozinha da Ruiva; sem alterar emissão, TEF ou XML.
- [x] Validar testes e layout digital: 8 testes aprovados e HTML real conferido no navegador com valores simulados R$ 10 dinheiro + R$ 5 PIX, sem emissão.
- [ ] Validar cupom de venda real e impressão física na Cozinha da Ruiva — depende de publicação autorizada e teste na impressora da loja; portal SEFAZ não foi alterado.

## Endereços — pacote aprovado
- [x] Ajustar CEP específico/geral no campo Bairro, feedback da busca e sugestões exclusivas Casa/Trabalho; ocultar Cidade/UF nos três formulários. 21 testes aprovados; formulário floral verificado no computador/celular com CEP simulado, sem pedido real.
- [ ] Realizar deploy dos ajustes de endereço na VPS conforme pedido atual — bloqueado: arquivos novos ainda ausentes no repositório GitHub (consulta confirmou 404); acesso direto à VPS não disponível nesta sessão. Não disparar deploy de versão anterior.
- [x] Isolar dados ao trocar telefone, cancelar respostas antigas e carregar o novo cadastro.
- [x] Novo, edição, apelidos, padrão, exclusão confirmada e prevenção de duplicados no catálogo e destinatário floral.
- [x] CEP opcional nos dois formulários; 21 testes aprovados e formulário floral verificado com dados simulados em desktop/celular, sem pedido/venda real.
- [ ] Validar leitura/gravação com cadastros reais na VPS após deploy autorizado — catálogo Terra Viva não disponível no preview; não publicado.

## Correção aprovada — divisão de mesas
- [x] Repassar valor parcial e forma inicial sem tratá-los como pagamento aprovado.
- [x] Preservar itens adicionais ao abrir Dividir formas e ao retomar cobrança persistida.
- [x] Impedir fechamento por itens enquanto houver itens ou saldo pendente, conferindo o estado persistido.
- [x] Exigir duas cobranças no fluxo de divisão e proteger contra duplo clique; 28 testes passaram e fluxo visual simulado R$ 50 + R$ 52 finalizou uma vez, sem venda ou nota real.
- [ ] Validar cobrança real dinheiro + TEF na Bon Appétit após deploy autorizado — bloqueado: sessão disponível é de revendedor e não dá acesso ao caixa da loja; PinPad físico não disponível.

## Perfil Floricultura
- [x] Ajustar origens para Balcão e Catálogo Online e padronizar a terminologia de catálogo nas telas da floricultura, sem alterar restaurantes; testes de isolamento aprovados, sem publicação.
- [x] Dashboard floral: títulos destacados, divisão das colunas, agenda única com tags, filtros data/turno e ordem por entrada no mesmo turno; 13 testes aprovados, sem publicação.
- [x] Turnos de entrega por dia da semana em Configurações > Horários (tabela company_delivery_shifts, catálogo filtra por dia; sem turnos no dia = sem entrega; sem cadastro = grade padrão 2h); 7 testes aprovados.
- [x] Aviso diário de agendamentos virou notificação no canto inferior direito, some em 5s (pausa com mouse em cima, botão ✕).
- [ ] Espelhar migração company_delivery_shifts na VPS antes de publicar (produção está na VPS).
- [ ] Validar os filtros na dashboard real da floricultura — Terra Viva não disponível entre as lojas da sessão autenticada do preview.
- [x] Criar perfil adicional isolado por empresa, com identidade verde e linguagem de catálogo
- [ ] Validar regressão em restaurante e piloto isolado antes de qualquer liberação geral

- [x] Preparar acionamento único 21/09/2026 00:00 BRT (somente diagnóstico + cópia de retorno do frontend)
- [x] Fixar uma única configuração de produção (publicação e validação usam só api.comandatech.com.br)
- [x] Retorno automático para a versão anterior se o teste após publicação falhar
- [x] Instaladores de impressão alinhados ao endereço de produção (ajustável por loja)
- [x] Versão 1.72.0-beta registrada em Novidades
- [x] Proteção independente contra tela branca e recuperação de arquivos antigos (1.72.3-beta)
- [x] Corrigir abertura do PDV no Safari/iPhone sem carregamento separado (1.72.4-beta)
- [x] Corrigir queda da Dashboard por pedido cancelado sem aparência definida (1.72.5-beta)
- [ ] Confirmar acesso efetivo à VPS (chave SSH não disponível nesta sessão) — bloqueado
- [ ] Inventário por loja e correção de divergências (etapa 4) — depende do acesso
- [ ] Piloto Lancheria da I9 (etapa 5) — depende do acesso e do responsável da loja
- [ ] Liberação gradual das demais lojas (etapa 6)
- [ ] Estabilização, contingência e relatório final (etapas 7-8)
- [ ] Validar impressão física piloto: Rei do Açaí com recibo V39 sem comanda; Bon Appetit com recibo + comanda — código validado, aguarda publicação e teste autorizado
- [x] Ajustar os sete detalhes visuais do recibo V39 do Rei do Açaí no programa v1.8.6; validação física ainda depende da loja
- [x] Ajustar separação entre produtos, troco e subtotal redundante no recibo do Rei do Açaí (sistema 1.74.11-beta / impressor 1.8.7); validação física ainda depende da loja
- [ ] Após validação física dos pilotos, liberar recibo obrigatório independente da comanda para as demais lojas

## Comanda individual (piloto I9) — plano v3.1 aprovado
- [ ] Banco: comanda_number, lista liberada, opção, reservas de fração, cobranças, funções com trava no servidor
- [ ] Opção nas configurações de Mesas (só lojas da lista)
- [ ] Garçom: número da comanda digitado ou lido pela câmera
- [ ] QR da mesa: número da comanda (só comanda aberta na mesma mesa; senão pendente)
- [ ] Janela "Cobrar Comanda" (várias comandas + importar fração) no Frente de Caixa / Mesas PDV V2
- [ ] Novidades + versão
- [ ] Espelhar banco na VPS antes de publicar — bloqueado: sem acesso à VPS nesta sessão
- [ ] Confirmar formato do código do cartão (leitura real) — aguarda usuário
- [ ] Decisões: frações, taxa de serviço, tempos — aguarda usuário

### Comanda individual — status da UI (piloto I9)
- [x] Opção nas configurações de Mesas (só lojas liberadas)
- [x] Garçom: número da comanda digitado ou pela câmera; transferência entre mesas
- [x] QR da mesa: campo do número da comanda (trava no servidor)
- [x] Cobrança: Frente de Caixa (menu lateral) e PDV V2 (lojas sem Frente de Caixa), várias comandas + importar 1/2, 1/4, 1/5, 1/8, 1/10
- [ ] Teste real na I9 (ligar a opção e testar com cartões) — aguarda usuário
- [ ] Espelhar banco e função do QR na VPS antes de publicar — sem acesso à VPS nesta sessão
- [ ] Novidades + versão 1.76.0-beta

- [x] Floricultura Etapa 1: tabela de dados do presente + regras (turnos 2h, cartão grátis, dedicatória manuscrita) — só perfil floricultura
- [ ] Floricultura Etapa 2: checkout guiado no catálogo
- [ ] Floricultura Etapa 3: destaque nos pedidos (copiar mensagem)
- [ ] Espelhar tabela order_gift_details na VPS antes de publicar

## Floricultura — destino por produto
- [x] Presente / para mim → retirada ou entrega no produto (após adicionais), data+turno, destinatário, endereço e cartão
- [x] Taxa por endereço de entrega distinto; endereço "para mim" preenche o cadastro
- [x] Popup de primeira compra; cupom oculto sem cupom ativo (só floricultura)
- [ ] Comanda de produção física separada por destino — itens já saem marcados "DESTINO N"; separar o papel exige ajuste na impressora, liberado só com autorização (regra de impressão por loja)
- [ ] Etapa 3: presente em destaque nos pedidos com botão Copiar

## Floricultura — pedidos para o mesmo dia (24/11)
- [x] Prazo de retirada selecionável (30 min a 6h) com aviso no catálogo.
- [x] Antecedência mínima para entrega no mesmo dia, opção de não aceitar e encerramento das entregas de hoje (volta amanhã).
- [x] Grade padrão de turnos de hora em hora (08h–19h); turnos personalizados preservados.
- [ ] Validar em loja floricultura real após implantação autorizada na VPS.

## Floricultura — acesso rápido às entregas de hoje (24/11)
- [x] Motinho verde/vermelha ao lado de Loja Aberta no PDV e cabeçalhos; exclusiva do perfil floricultura, com descrição acessível.
- [x] Compartilhar a configuração existente com Horários e catálogo; preservar retirada, prazos, agendamentos futuros e retorno no dia seguinte.
- [x] 50 testes de regras/regressão/persistência; PDV real com dados isolados conferido em computador/celular: encerrar, recarregar, reabrir em Horários, filtrar turnos, atualizar outra sessão, falha de gravação e isolamento de restaurantes. Sem alterar lojas reais.
- [ ] Validar operação real na floricultura da VPS — depende de implantação autorizada e acesso à loja.

## Floricultura — identidade visual de acesso e PDV (27/11)
- [x] Aplicar identificação síncrona no recarregamento, limitada à aba/empresa/rota, com limpeza ao sair e isolamento de restaurantes.
- [x] Validar recarregamento antes de carregar o aplicativo e retorno ao login tradicional; 324 testes aprovados.
- [ ] Conferir F5 no PDV floral real — acesso disponível abre somente o painel do revendedor; bootstrap e links de login conferidos no navegador.
- [x] Pedido Express em verde escuro somente no perfil floricultura; restaurantes mantêm o botão atual.
- [x] Título, descrição, cor do navegador e favicon florais no link de floricultura e nas empresas reconhecidas pelo módulo; logo e subtítulo centralizados reutilizados.
- [x] Links floral e tradicional conferidos no navegador; 317 testes e build aprovados, sem publicação.
- [ ] Conferir o botão no PDV de uma floricultura real — a sessão disponível é de revendedor e não abriu uma loja floral.

## NF-e — duplicação atualizada e busca (30/11)
- [x] Duplicar no monitor e atualizar cadastros da mesma empresa, mantendo preços/quantidades e identidade fiscal nova.
- [x] Buscar cliente/CNPJ com normalização e consultar além das primeiras 200 notas nas duas listagens.
- [x] 348 testes aprovados e fluxo visual controlado: busca CNPJ formatado/nome sem acento, duplicação atualiza cliente/produto e conserva 3 × R$19,90; sem emissão, alteração de loja real ou publicação.
- [ ] Conferir duplicação de nota real — acesso autenticado disponível está sem empresa; exige contexto autorizado da loja. Nenhuma transmissão fiscal deve ser feita para testar.
