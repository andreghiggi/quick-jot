import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ClipboardList } from 'lucide-react';
import { useAuthContext } from '@/contexts/AuthContext';
import { useCompanyProfile } from '@/hooks/useCompanyProfile';

interface ChangelogEntry {
  date: string;
  version: string;
  type: 'fix' | 'feature' | 'improvement';
  description: string;
}

const changelog: ChangelogEntry[] = [
  {
    date: '15/12/2026',
    version: '1.76.0-beta',
    type: 'feature',
    description: 'Impressão: nova escolha "1 impressora" ou "2 impressoras" em Configurações → Impressão. Com 2 impressoras, cada categoria e subcategoria pode ter a sua impressora (por exemplo, lanches na cozinha e bebidas no salão) e o pedido é dividido automaticamente; a subcategoria sem escolha herda a da categoria. Lojas com 1 impressora continuam exatamente como antes. Sem alterações em cobrança, TEF, emissão fiscal ou no programa de impressão.',
  },
  {
    date: '13/12/2026',
    version: '1.76.0-beta',
    type: 'fix',
    description: 'Pedidos: atualização automática de segurança a cada 15 segundos, mesmo quando a conexão de avisos aparece como conectada. Ao voltar para a janela, a lista também é conferida automaticamente, preservando pedidos, cobrança e impressão.',
  },
  {
    date: '30/11/2026',
    version: '1.76.0-beta',
    type: 'feature',
    description: 'Configurações → Geral: envio, substituição e remoção do logotipo da empresa, separado do banner. Usa o campo já disponível no DANFE NF-e e nas impressões NFC-e que recebem a logo, preservando proporções e regras existentes. Personalização do PDF oficial da NFS-e depende de confirmação do serviço fiscal; nenhuma alteração em emissão, XML ou TEF.',
  },
  {
    date: '30/11/2026',
    version: '1.76.0-beta',
    type: 'fix',
    description: 'NF-e: o número oficial passa a aparecer no Monitor, nos detalhes e na listagem mesmo quando o serviço fiscal informa somente a chave de acesso. A busca também reconhece esse número, e os retornos de autorização passam a registrá-lo pela chave quando ausente. Correção dos registros antigos preparada para implantação; sem emitir ou retransmitir notas, alterar séries, NFC-e ou TEF.',
  },
  {
    date: '30/11/2026',
    version: '1.76.0-beta',
    type: 'improvement',
    description: 'NF-e: duplicação disponível também no Monitor, atualizando cadastro do cliente, produtos e regras tributárias da mesma loja, sem alterar preços unitários ou quantidades originais. Cadastros ausentes ou ambíguos exigem revisão. Busca por nome e CNPJ/CPF com ou sem formatação nas duas listagens, incluindo notas além das 200 mais recentes. Duplicar não emite nota nem reutiliza a identidade fiscal da original; NFC-e, caixa e TEF permanecem intocados.',
  },
  {
    date: '27/11/2026',
    version: '1.76.0-beta',
    type: 'fix',
    description: 'Floricultura: título e ícone verdes da aba são definidos antes do carregamento do sistema, inclusive ao recarregar a última tela da loja. A identificação é temporária e exclusiva da aba, removida ao sair ou identificar restaurante; o login tradicional mantém a marca vermelha. Sem alterações em pedidos, cobranças, TEF ou emissão fiscal.',
  },
  {
    date: '24/11/2026',
    version: '1.76.0-beta',
    type: 'fix',
    description: 'Registro de vendas: campos temporários da seleção de produtos não são mais enviados junto dos itens, corrigindo a falha de gravação no Pedido Express. A proteção também vale para tentativas pendentes salvas no navegador, mantendo os mesmos identificadores da venda e dos itens, os valores e os vínculos. Nenhuma alteração no motor TEF, nas cobranças ou na emissão fiscal.',
  },
  {
    date: '24/11/2026',
    version: '1.76.0-beta',
    type: 'fix',
    description: 'Cobranças: mesas quitadas em várias formas, por pessoas ou por itens são finalizadas antes de aguardar a NFC-e. Pedido Express registra no caixa o TEF aprovado também na confirmação direta. Venda Rápida respeita a integração cadastrada, reutiliza o pagamento aprovado e limpa o carrinho após registrar a venda. Tentativas de gravação preservam os identificadores para não duplicar venda ou itens. Frente de Caixa: impressão real do comprovante não fiscal em piloto exclusivo da Lancheria da I9, sem duplicar DANFE ou comprovante de crediário. Motor TEF homologado preservado; validação física pendente.',
  },
  {
    date: '24/11/2026',
    version: '1.76.0-beta',
    type: 'improvement',
    description: 'Floricultura: botão de motinho ao lado de Loja Aberta no PDV e no cabeçalho dos pedidos. Verde indica entregas de hoje liberadas; vermelho, encerradas. Um clique encerra ou reabre as entregas de hoje, mantendo retirada, prazos e agendamentos futuros. Sincronizado com Configurações → Horários e catálogo; amanhã a regra habitual volta automaticamente. Restaurantes não foram alterados.',
  },
  {
    date: '24/11/2026',
    version: '1.76.0-beta',
    type: 'feature',
    description: 'Perfil Floricultura: novo cartão Pedidos para o Mesmo Dia em Configurações → Horários. A loja escolhe o tempo de retirada (de 30 minutos a 6 horas) e o catálogo avisa o cliente ao escolher Retirada na loja. Também define a antecedência mínima para entrega no mesmo dia (ou não aceita), e pode encerrar as entregas de hoje com um clique, voltando sozinho amanhã. Turnos de entrega padrão passam a ser de hora em hora (08h às 19h); turnos já personalizados pela loja são mantidos. Restaurantes não foram alterados.',
  },
  {
    date: '24/11/2026',
    version: '1.76.0-beta',
    type: 'feature',
    description: 'Floriculturas e restaurantes: controle Loja Aberta/Loja Fechada abaixo do nome no PDV e na dashboard. Um clique altera o atendimento só hoje; amanhã os horários normais voltam automaticamente. O fechamento bloqueia novos pedidos online e no QR da mesa e é respeitado pela saudação do WhatsApp, sem alterar caixa, pagamentos ou pedidos existentes.',
  },
  {
    date: '11/11/2026',
    version: '1.76.0-beta',
    type: 'fix',
    description: 'Frente de Caixa: pagamento com valor alocado em TEF libera somente Salvar + NFC-e. A obrigatoriedade fiscal também vale para atalhos e registro da venda, independentemente da configuração de pré-venda da loja. Comunicação com o PinPad, impressão e vendas existentes não foram alteradas.',
  },
  {
    date: '03/11/2026',
    version: '1.76.0-beta',
    type: 'fix',
    description: 'Cobrança de mesas: Dividir formas preserva os itens adicionados e o valor parcial em dinheiro como preenchimento inicial, sem registrar pagamento antes da confirmação. A divisão exige pelo menos duas cobranças e quitação exata, com proteção contra cliques repetidos. Na cobrança por itens, o fechamento confere os itens e o saldo persistidos. Opções de cartão e integração TEF mantidas.',
  },
  {
    date: '03/11/2026',
    version: '1.76.0-beta',
    type: 'improvement',
    description: 'Perfil Floricultura: filtro de origens somente com Balcão e Catálogo Online; linguagem de catálogo padronizada nas telas de pedidos, produtos, categorias, adicionais, cupons, configurações e pagamentos. Restaurantes mantêm seus nomes e origens anteriores.',
  },
  {
    date: '10/10/2026',
    version: '1.76.0-beta',
    type: 'feature',
    description: 'Confirmação automática de pedidos: nova opção em Configurações → Impressão, disponível para todas as lojas (desligada por padrão). Ligada, o pedido do cardápio online é confirmado sozinho após a impressão e o cliente recebe a confirmação no WhatsApp, sem clicar em Confirmar. Pedidos agendados fora do horário seguem com confirmação manual, e a mensagem sai uma única vez mesmo com várias telas abertas. Nada mudou em caixa, TEF ou fiscal.',
  },
  {
    date: '10/10/2026',
    version: '1.74.21-beta',
    type: 'improvement',
    description: 'Comanda de produção do Garçom (mesas/comandas) mais enxuta: removidas a faixa ">> PEDIDO MESA <<" e a linha "Pronto até". Mantidos a caixa do cabeçalho, comanda, mesa, data/hora, itens com [ 1x ] e divisórias.',
  },
  {
    date: '10/10/2026',
    version: '1.74.20-beta',
    type: 'feature',
    description: 'Botão "Imprimir comanda" liberado para todas as lojas com Controle de Mesas/Garçom: na cobrança de mesa ou comanda, imprime a conferência no layout padrão (mesa/comanda, horário de abertura, trocas de mesa, itens e TOTAL). Requer programa de impressão 1.8.15 para o visual completo.',
  },
  {
    date: '09/10/2026',
    version: '1.74.19-beta',
    type: 'improvement',
    description: 'Piloto Lancheria da I9: a conferência da comanda não tem mais linhas tracejadas no cabeçalho nem abaixo dele, e termina no TOTAL, sem tracejado final e sem "Obrigado pela preferência". Programa de impressão 1.8.15.',
  },
  {
    date: '09/10/2026',
    version: '1.74.18-beta',
    type: 'improvement',
    description: 'Piloto Lancheria da I9: a conferência da comanda ficou mais limpa — o cabeçalho mostra só mesa/comanda e a abertura, o tracejado aparece apenas quando há troca de mesa, e o papel termina no TOTAL (sem nome da loja, sem "Conferência de conta" e sem "Obrigado pela preferência"). Programa de impressão 1.8.14.',
  },
  {
    date: '09/10/2026',
    version: '1.74.17-beta',
    type: 'feature',
    description: 'Piloto Lancheria da I9: o botão "Imprimir comanda" na cobrança agora imprime a conferência com mesa e comanda, horário de abertura e trocas de mesa dentro da caixa do cabeçalho, e os itens no mesmo formato do recibo do pedido (com observações). Demais lojas sem mudança.',
  },
  {
    date: '09/10/2026',
    version: '1.74.16-beta',
    type: 'fix',
    description: 'Faturamento: itens extras adicionados na hora de cobrar um pedido agora entram no total do pedido e no faturamento do painel. Mesas e comandas seguem com o faturamento próprio na aba Mesas do PDV. Nada mudou em caixa, fiscal, TEF ou impressão.',
  },
  {
    date: '09/10/2026',
    version: '1.74.15-beta',
    type: 'fix',
    description: 'Garçom: o "Adicionar Itens" voltou a abrir no estilo cardápio (categorias e produtos em cards com foto) em todas as lojas, igual ao Pedido Express. Nada mudou em impressão, valores ou fechamento da comanda.',
  },
  {
    date: '09/10/2026',
    version: '1.74.14-beta',
    type: 'improvement',
    description: 'Menos tráfego: o painel e o PDV deixaram de consultar a Venda Rápida a cada minuto nas lojas que não usam esse recurso (segue ativo só na Amore Mio). Pedidos antigos de setembro que ficaram como "não impressos" foram baixados e uma rotina automática duplicada de NFC-e foi removida. Nada mudou em vendas, fiscal, TEF ou impressão.',
  },
  {
    date: '09/10/2026',
    version: '1.74.13-beta',
    type: 'improvement',
    description: 'Frente de Caixa: a conferência de cartão aprovado sem venda deixou de consultar o servidor a cada minuto. Agora ela roda só ao abrir a tela e ao abrir a cobrança, e a aprovação do PinPad fica guardada no próprio computador até a venda ser salva — se a tela fechar ou a internet cair, o aviso aparece ao reabrir. Nada mudou na cobrança, no PinPad, no fiscal ou na impressão.',
  },
  {
    date: '09/10/2026',
    version: '1.74.12-beta',
    type: 'fix',
    description: 'Venda Rápida: as vendas passam a somar no card “Faturamento” do PDV e no “Faturamento do Dia” do painel, sem contar nada em dobro. Ao finalizar uma venda rápida, o caixa e o valor da gaveta atualizam na hora, sem precisar recarregar a tela. Nenhum fluxo fiscal, TEF ou de impressão foi alterado.',
  },
  {
    date: '23/09/2026',
    version: '1.74.11-beta',
    type: 'fix',
    description: 'Recibo do Rei do Açaí v1.8.7: cada produto passa a ser separado do anterior por uma linha tracejada; pedidos em dinheiro mostram “TROCO PARA” quando solicitado; e retiradas sem diferença de valor exibem somente o TOTAL, mantendo Subtotal e Entrega quando necessários. É preciso baixar novamente o auto_printer e reabrir o iniciar_impressao. Nenhum pedido existente foi reenfileirado e nenhum fluxo de venda, caixa, TEF, PinPad ou documento fiscal foi alterado.',
  },
  {
    date: '23/09/2026',
    version: '1.74.9-beta',
    type: 'fix',
    description: 'Recibo do Rei do Açaí v1.8.6: cabeçalho completo até o cliente dentro de um box de linha grossa; Pedido Express e Pronto até em uma linha; grupos sublinhados; subtotal sem sobreposição; observação em faixa invertida; e respostas como “Sim, preciso” com apenas um sinal de +. Nenhum pedido, venda, caixa, TEF, PinPad ou documento fiscal foi alterado.',
  },
  {
    date: '22/09/2026',
    version: '1.74.6-beta',
    type: 'fix',
    description: 'Programa de impressão v1.8.3: quando o complemento gráfico do Windows (win32ui) não carrega no computador da loja, o programa passa a usar um caminho alternativo que já existe no Windows e imprime o mesmo layout completo do recibo (faixas pretas com texto branco, linhas divisórias e valores alinhados), como funcionava antes. Não é necessário instalar nada no computador da loja: basta baixar o auto_printer novo e reiniciar o programinha. Nenhum pedido, venda, caixa, TEF, PinPad ou documento fiscal foi alterado.',
  },
  {
    date: '22/09/2026',
    version: '1.74.5-beta',
    type: 'fix',
    description: 'Troco no recibo: pedidos lançados pelo Pedido Express com pagamento em dinheiro e troco voltam a imprimir a linha "TROCO PARA: R$ ..." no recibo (a observação era gravada com dois-pontos e o gerador do recibo não a reconhecia). A reimpressão pelo card do pedido na Dashboard também passa a reconhecer as duas grafias. Correção pontual: nenhum valor, cálculo, pedido, venda, caixa, TEF, PinPad ou documento fiscal foi alterado, e nenhuma outra loja é impactada.',
  },
  {
    date: '22/09/2026',
    version: '1.74.4-beta',
    type: 'fix',
    description: 'Programa de impressão v1.8.2: a faixa preta do recibo volta a mostrar "CLIENTE: Nome do cliente", igual ao layout padrão, e nomes longos passam a quebrar em duas linhas dentro da faixa sem cortar letras. Nenhum pedido, venda, caixa, TEF, PinPad ou documento fiscal foi alterado.',
  },
  {
    date: '22/09/2026',
    version: '1.74.3-beta',
    type: 'fix',
    description: 'Programa de impressão v1.8.1: o recibo passa a sair no layout padrão direto pela impressora térmica, sem depender de nenhum complemento do Windows. Subtotal, total, taxa de entrega e telefone deixam de quebrar em duas linhas (rótulo à esquerda, valor à direita na mesma linha), o preço do produto volta para a linha do próprio produto em vez de aparecer depois dos adicionais, as linhas tracejadas voltam a separar cabeçalho, cliente, itens e totais, e o aviso de erro que aparecia ao abrir o programa foi removido por não se aplicar às impressoras térmicas. Nenhum pedido, venda, caixa, TEF, PinPad ou documento fiscal foi alterado.',
  },
  {

    date: '22/09/2026',
    version: '1.74.2-beta',
    type: 'fix',
    description: 'Programa de impressão v1.8.0: acentos corrigidos no recibo (a impressora passa a receber a tabela de caracteres correta), ícones que saíam como "?" foram substituídos por texto, itens, adicionais e títulos de grupo saem em negrito com marcador, linhas tracejadas voltaram a separar os blocos e o nome da loja sai em destaque no cabeçalho. Pedido cancelado agora some da tela na hora, sem precisar atualizar a página. Nenhum pedido, venda, caixa, TEF, PinPad ou documento fiscal foi alterado.',
  },
  {
    date: '22/09/2026',
    version: '1.74.1-beta',
    type: 'fix',
    description: 'Atualização automática restaurada em todas as lojas: pedidos novos, mesas criadas e itens de comanda voltam a aparecer sozinhos, sem precisar atualizar a página. A conexão de tempo real passa a ser renovada junto com a sessão do usuário (antes ficava muda depois de cerca de 1 hora aberta), as telas de mesas e comandas ganharam nome de canal único por tela e recarga de segurança a cada 15 segundos quando a conexão cai, e voltar para a aba ou recuperar a internet dispara atualização imediata. Nenhum pedido, venda, caixa, impressão, TEF ou documento fiscal foi alterado.',
  },
  {
    date: '22/09/2026',
    version: '1.74.0-beta',
    type: 'feature',
    description: 'PDV V2: novo botão opcional "+ Informar CPF/CNPJ" na própria tela de cobrança, logo acima de confirmar o pagamento, com opção de remover. Sem informar nada, a venda segue igual e a nota sai sem destinatário — nada trava a emissão. Os pop-ups de CPF que interrompiam o fluxo deixaram de aparecer, inclusive quando o pagamento é feito na maquininha. Programa de impressão v1.7.9: quando o complemento gráfico do Windows estiver indisponível, o recibo passa a sair com negrito, centralização e faixa invertida usando os recursos da própria impressora, em vez de texto plano, e o programa avisa em destaque na abertura quando estiver no modo simples. Nenhum pedido, venda, caixa, TEF, PinPad ou documento fiscal foi alterado.',
  },
  {
    date: '22/09/2026',
    version: '1.73.2-beta',
    type: 'fix',
    description: 'Impressão piloto no Rei do Açaí e Bon Appetit: o recibo obrigatório foi separado da comanda de produção. O Rei passa a receber somente o recibo V2/V39 completo em 58 mm, enquanto a Bon Appetit recebe o recibo completo e mantém sua comanda de produção em 80 mm. A opção Comanda de produção controla apenas o papel da cozinha. Nenhum pedido, venda, caixa, TEF, PinPad ou documento fiscal foi alterado.',
  },
  {
    date: '21/09/2026',
    version: '1.73.1-beta',
    type: 'fix',
    description: 'Fotos novas voltaram a aparecer em categorias, subcategorias, produtos, combos, adicionais e banner. O envio funcionava, mas o servidor não encontrava a imagem recém-gravada (novo formato de pasta do serviço de arquivos) e a foto sumia; agora as imagens novas e as antigas são entregues corretamente. Além disso, quando o envio falhar, a tela mostra o motivo real em vez de apenas "Erro ao enviar imagem". Nenhum pedido, venda, caixa, impressão, TEF ou documento fiscal foi alterado.',
  },
  {
    date: '21/09/2026',
    version: '1.73.0-beta',
    type: 'feature',
    description: 'Painel Admin: novo botão "Ativar acesso" em cada loja. Ele cria a conta de entrada da loja (e-mail e senha, mínimo 6 caracteres) já vinculada como administradora — resolve as lojas cadastradas antes que ficavam sem login. Se o e-mail já existir, apenas a senha é atualizada. O botão "Nova Empresa" também passa a criar loja e login juntos, com e-mail e senha obrigatórios. Nenhum pedido, venda, caixa, impressão, TEF ou documento fiscal foi alterado.',
  },
  {
    date: '21/09/2026',
    version: '1.72.5-beta',
    type: 'fix',
    description: 'Bon Appetit: corrigida a queda da Dashboard poucos segundos após abrir. Pedidos com a situação "Cancelado" não tinham aparência definida e derrubavam a tela inteira quando a lista de pedidos terminava de carregar. Agora o pedido cancelado é exibido normalmente, reconhecido pela própria situação, e qualquer situação desconhecida passa a aparecer de forma neutra sem quebrar Dashboard, PDV ou abas. Nenhum pedido, venda, caixa, impressão, TEF ou documento fiscal foi alterado.',
  },
  {
    date: '21/09/2026',
    version: '1.72.4-beta',
    type: 'fix',
    description: 'Bon Appetit: corrigida a falha de abertura do PDV em alguns iPhones. A tela principal deixa de depender do carregamento separado que o Safari não conseguia resolver e a abertura da gaveta aguarda a identificação segura da loja. Mensagens futuras também aparecem completas para diagnóstico. Nenhum dado, pagamento, impressão, TEF ou documento fiscal foi alterado.',
  },
  {
    date: '21/09/2026',
    version: '1.72.3-beta',
    type: 'fix',
    description: 'Abertura sempre visível: além da proteção interna, o sistema agora tem uma tela de recuperação independente. Se a página não apresentar conteúdo, aparece o botão "Recarregar"; carregamentos e redirecionamentos mostram seu estado, e arquivos técnicos antigos são limpos apenas quando falham após uma atualização. Sessão e dados da loja são preservados. Nenhuma regra de venda, caixa, cardápio, impressão, TEF ou fiscal foi alterada.',
  },
  {
    date: '21/09/2026',
    version: '1.72.2-beta',
    type: 'fix',
    description: 'Fim da tela branca ao abrir o sistema: se alguma tela falhar, agora aparece uma mensagem clara com o botão "Recarregar" em vez de tela vazia. Além disso, logo depois de uma atualização, o navegador que ainda guardava a versão antiga recarrega sozinho uma vez e abre a versão nova. Nenhuma regra de venda, caixa, cardápio, impressão, TEF ou fiscal foi alterada.',
  },
  {
    date: '21/09/2026',
    version: '1.72.1-beta',
    type: 'fix',
    description: 'Correção do aviso "Erro ao carregar o app": essa tela aparecia mesmo com o sistema funcionando, porque qualquer erro da página (imagem, extensão do navegador ou script externo) apagava o aplicativo já aberto. Agora ela só aparece quando o sistema realmente não conseguiu iniciar. Também: enquanto o sistema confere as permissões da loja aparece o indicador de carregamento em vez de tela vazia, e se alguma verificação não responder em poucos segundos a tela é liberada com a última informação conhecida. A entrada deixa de ficar presa quando os dados do usuário demoram. Nenhuma regra de venda, caixa, cardápio, impressão, TEF ou fiscal foi alterada.',
  },
  {
    date: '20/09/2026',
    version: '1.72.0-beta',
    type: 'improvement',
    description: 'Retomada com mínimo impacto: a publicação do sistema agora usa um único endereço de produção, impedindo que um pacote suba apontando para o lugar errado. Depois de publicar, o sistema é testado automaticamente e, se algo falhar, a versão anterior volta imediatamente ao ar. Os instaladores de impressão passaram a usar o endereço atual de produção, ainda podendo ser ajustados por loja. Também foi preparada uma verificação única de madrugada que apenas confere se tudo está saudável e guarda uma cópia de retorno, sem publicar nada, sem tocar em dados, notas fiscais, TEF ou configurações das lojas.',
  },
  {
    date: '14/09/2026',
    version: '1.71.5-beta',
    type: 'fix',
    description: 'Mais segurança no atendimento: comandas sem nome chegam à cozinha; o cardápio aguarda adicionais e horários antes de liberar pedidos; a NFC-e inicia sem esperar a impressão das vias do cartão; a reimpressão TEF permanece acessível; ajustes de quantidade não trocam marcações de itens pagos; e a recuperação fiscal preserva chave, protocolo, QR Code e XML já gravados.',
  },
  {
    date: '26/08/2026',
    version: '1.70.1-beta',
    type: 'improvement',
    description: 'Venda Rápida: o campo "Informar preço" (quando o produto está cadastrado sem preço) agora funciona como máscara de moeda em centavos. Basta digitar os números: 135 vira R$ 1,35 e 1180 vira R$ 11,80, sem precisar digitar vírgula ou ponto. O valor confirmado é exatamente o que aparece na tela.',
  },
  {
    date: '26/08/2026',
    version: '1.68.7-beta',
    type: 'fix',
    description: 'Impressão (somente Amore Mio): auto_printer.py v1.7.3 deixa a comanda e o recibo iguais aos PDFs de referência. O nome do produto não é mais cortado na margem direita (agora sai "1x Nome do item" com quebra de linha), a previsão volta à ordem correta ("Pronto até: 20:41"), o recibo recupera separadores tracejados, subtotal/total alinhados à direita, bloco de pagamento e o rodapé "Obrigado pela preferência!". Também acabou a sobreposição de linhas no rodapé, e as fontes ficaram maiores e com o peso correto no papel de 80mm. Para aplicar: baixar novamente o auto_printer.py em Configurações → Impressão e reiniciar o iniciar_impressao.cmd. Nenhuma outra loja foi alterada.',
  },
  {

    date: '26/08/2026',
    version: '1.68.6-beta',
    type: 'fix',
    description: 'Impressão (somente Amore Mio): auto_printer.py v1.7.2 passa a interpretar os blocos reais do Layout V2, em vez de reduzir o HTML a texto simples. Comanda e recibo recuperam a hierarquia dos PDFs de referência, com fontes em pontos, títulos e pedido maiores, faixa preta, alinhamentos, itens e totais proporcionais. A largura fica limitada ao papel configurado (58mm/80mm), inclusive ao testar no Microsoft Print to PDF em A4. É necessário baixar o printer atualizado e reiniciar o iniciar_impressao.cmd.',
  },
  {
    date: '26/08/2026',
    version: '1.68.5-beta',
    type: 'fix',
    description: 'Impressão (Amore Mio): a comanda de produção voltou ao layout V2 de referência e agora respeita o tamanho de papel configurado em Configurações. O auto_printer.py v1.7.1 estava fixo em 58mm/32 colunas, fazendo a impressão sair estreita e minúscula no papel de 80mm da loja. Agora título, modalidade, número do pedido, faixa preta do cliente, data/hora, "Pronto até", itens e rodapé têm tamanhos e pesos próprios, e o script lê papel e layout direto do painel. Para aplicar: baixar novamente o auto_printer.py em Configurações → Impressão, substituir em C:\\ComandaTech e reiniciar o iniciar_impressao.cmd. Nenhuma outra loja foi alterada.',
  },
  {
    date: '26/08/2026',
    version: '1.68.3-beta',
    type: 'improvement',
    description: 'Venda Rápida (Amore Mio): agora é uma venda pura de caixa. Não pergunta mais "Imprimir recibo de venda?", não gera pedido e não envia comanda de produção. O valor entra no caixa na forma de pagamento escolhida e a venda aparece no Relatório de Vendas como Venda Rápida, com os itens no detalhe.',
  },
  {
    date: '26/07/2026',
    version: '1.63.4-beta',
    type: 'fix',
    description: 'WhatsApp: corrigida a geração de QR Code quando a instância ainda ficava aberta no servidor, mas a loja precisava conectar outro número. Agora o sistema força logout seguro, limpa o número antigo daquela loja e libera novo QR Code para reconectar quantas vezes precisar.',
  },
  {
    date: '17/07/2026',
    version: '1.61.15-beta',
    type: 'fix',
    description: 'Monitor NFC-e: corrigido o 404 no PUT de atualização da NFC-e financeira CRED-*. O nfce-proxy agora testa múltiplas rotas (PUT/PATCH/POST em /nfce-api/{id}, /nfce-api/atualizar/{id} e /nfce-api/{id}/atualizar) e, se todas falharem, chama /reprocessar enviando o payload sanitizado no body — sem consumir nova numeração e sem novo external_id. Padrão homologado 13699 mantido (CFOP 5949, CSOSN 900, CST 49, alíquotas 0, cClassTrib 000001).',
  },
  {
    date: '17/07/2026',
    version: '1.61.14-beta',
    type: 'fix',
    description: 'Monitor NFC-e: NFC-e financeira de crediário (CRED-*) rejeitada agora é corrigida na própria Fiscal Flow via PUT antes do /reprocessar. Isso impede reenviar o XML antigo com CSOSN 400 / CST 07; se o PUT não for confirmado, o reprocessamento é abortado e o motivo fica registrado. Continua sem novo external_id e sem consumir nova numeração fiscal.',
  },
  {
    date: '17/07/2026',
    version: '1.61.13-beta',
    type: 'fix',
    description: 'Monitor NFC-e: reprocessar NFC-e financeira de crediário (CRED-*) não reemite mais com novo external_id e não consome nova numeração fiscal. Agora usa somente o /reprocessar da Fiscal Flow para a própria nfce_id rejeitada, com payload limpo igual ao padrão autorizado nº 13699: CFOP 5949, CSOSN 900, CST 49, alíquotas 0 e cClassTrib 000001, sem aliases duplicados ou grupos manuais que geravam XML inválido.',
  },
  {
    date: '17/07/2026',
    version: '1.61.12-beta',
    type: 'fix',
    description: 'NFC-e financeira de crediário: removidos aliases diretos de XML zerados (vBC, pPIS, vPIS, pCOFINS, vCOFINS) do payload CRED-*. O padrão agora fica igual ao da nota financeira autorizada nº 13699 da Cozinha da Ruiva: CFOP 5949, CSOSN 900, PIS/COFINS CST 49, alíquotas 0 e cClassTrib 000001, sem tags manuais que geravam PISOutr/COFINSOutr inválido. Ajuste restrito ao fluxo financeiro de crediário/Monitor NFC-e.',
  },
  {
    date: '09/07/2026',
    version: '1.56.0-beta',
    type: 'feature',
    description: 'Editar Pedido (lápis nos cards): trocar a modalidade para Entrega agora abre o mesmo fluxo do cardápio online — endereços salvos do cliente com seletor + botão Novo endereço, campos estruturados (Logradouro, Número, Complemento, Bairro, Referência) e as opções de entrega cadastradas na loja (cidade/interior ou bairros atendidos), calculando a taxa automaticamente. Endereços novos são salvos no cadastro do cliente. Pedidos de "Cliente Loja" que virarem Entrega passam a exigir a seleção de um cliente real (reaproveita o modal do Frente de Caixa). Bairros fora da lista de atendimento mantêm taxa zero com aviso. O recibo do motoboy e a notificação WhatsApp continuam sendo disparados ao salvar a edição.',
  },
  {
    date: '08/07/2026',
    version: '1.55.2-beta',
    type: 'fix',
    description: 'Fiscal: CFOP dos itens de NFC-e agora SEMPRE vem da regra tributária vinculada ao produto. O campo CFOP do cadastro do produto passa a ser ignorado na emissão, evitando saídas com CFOP 5102 quando a regra exige 5101. NCM e CEST continuam podendo vir do produto (quando preenchidos) e caem para a regra tributária se vazios. Aplica-se a PDV, PDV V2, Frente de Caixa, Pedido Express, Cobrança de comanda e Financeiro. Sem alteração em NF-e avulsa, Compras/Importar XML, cadastro de produtos ou combos.',
  },
  {
    date: '08/07/2026',
    version: '1.55.1-beta',
    type: 'fix',
    description: 'Compras → Importar XML: produtos já importados anteriormente do mesmo fornecedor agora são reconhecidos também pelo histórico de vínculo fornecedor + código do item no XML, além do EAN/GTIN. Isso evita recriar produto quando o XML vem sem EAN ou com EAN divergente, mas já houve importação anterior mapeada para um produto cadastrado.',
  },
  {
    date: '01/07/2026',
    version: '1.46.4-beta',
    type: 'fix',
    description: 'Compras → Importar XML: corrigida a entrada de estoque para respeitar o fator de conversão (quantidade do XML × fator) e usar o tipo de movimento aceito pelo backend. A tela agora acusa erro se a movimentação não for gravada, evitando nota lançada com produtos zerados.',
  },
  {
    date: '25/06/2026',
    version: '1.35.1-beta',
    type: 'fix',
    description: 'Menu lateral: ao ativar/desativar módulos no painel administrativo, a sidebar agora sincroniza imediatamente a lista de módulos da empresa atual. Isso corrige o caso em que o módulo NF-e já estava ativo, mas o grupo Movimentações ainda não aparecia até recarregar ou trocar de contexto.',
  },
  {
    date: '15/06/2026',
    version: '1.22.10-beta',
    type: 'fix',
    description: 'Menu lateral: corrigida a sidebar real usada pelo PDV. Frente de Caixa volta a aparecer no Menu Principal quando o módulo Mercado está ativo, junto de PDV, Pedidos e Comandas. Fiscal e NFC-e Monitor foram movidos para um grupo próprio Fiscal. Ajuste apenas de navegação; sem alteração em TEF, PinPad, NFC-e, emissão fiscal, impressão ou cobrança.',
  },
  {
    date: '15/06/2026',
    version: '1.22.8-beta',
    type: 'feature',
    description: 'Novo "Histórico de Comandas" no PDV V2 (logo abaixo de Pedidos): acesse comandas finalizadas mesmo após o fechamento do caixa, com filtro de data e busca por cliente/observação. Ações disponíveis: reimprimir venda, reimprimir comprovante TEF, reimprimir/cancelar NFC-e. Cancelar venda continua restrito ao caixa atual aberto. Cancelamento de venda agora exige motivo (mínimo 20 caracteres) e grava automaticamente em log próprio quem cancelou, data/hora e se houve estorno TEF — vendas canceladas mostram esses dados no card. Sem alteração em TEF, PinPad, NFC-e ou no fluxo de cobrança.',
  },
  {
    date: '15/06/2026',
    version: '1.22.7-beta',
    type: 'fix',
    description: 'Relatório TEF PinPad: corrigida a consolidação para incluir também vendas finalizadas direto no PDV V2, além dos pedidos. As transações TEF do dia 14/06 gravadas apenas na venda PDV agora entram no relatório, sem depender se a origem foi cardápio, Pedido Express, balcão ou mesa. Maquininha móvel não é classificada como TEF. Sem alteração em TEF, PinPad, NFC-e, cobrança ou estorno.',
  },
  {
    date: '15/06/2026',
    version: '1.22.6-beta',
    type: 'fix',
    description: 'Fechamento de caixa: todo pagamento cobrado/finalizado agora entra na base do relatório, independentemente da origem (balcão, Pedido Express, online/cardápio, retirada, delivery ou mesa). Pedidos cobrados sem venda PDV vinculada também são consolidados pela forma de pagamento registrada. Sem alteração em TEF, PinPad, NFC-e ou no fluxo de cobrança.',
  },
  {
    date: '15/06/2026',
    version: '1.22.3-beta',
    type: 'fix',
    description: 'Impressão V2: corrigida a origem que ainda mandava adicionais como lista plana para Margen e demais lojas V2. Cardápio público e Pedido Express agora enviam os grupos estruturados para qualquer loja com Layout V2/V3 ativo — grupos reais como "Sabores"/"Borda" imprimem o rótulo com ■ sublinhado mesmo quando há só 1 grupo; apenas o grupo genérico "Adicionais" continua oculto quando é único. auto_printer.py v8.39. TEF, PinPad, NFC-e, Multi-Pagamento, cobranças e V1 não foram alterados.',
  },
  {
    date: '15/06/2026',
    version: '1.22.2-beta',
    type: 'improvement',
    description: 'auto_printer.py v8.38: liberados para TODAS as lojas com Layout V2 ativo os ajustes de impressão que estavam restritos à Lancheria da i9 — rótulo de grupo com ■ sublinhado, endereço invertido, adicionais com "+", "Pronto até" no recibo V2 e modo compacto/economia de papel no GDI. Lojas V1/V3 continuam intactas. TEF, PinPad, NFC-e, Multi-Pagamento e cobranças não foram alterados.',
  },
  {
    date: '14/06/2026',
    version: '1.21.9-beta',
    type: 'improvement',
    description: 'Comanda de produção V2 e recibo V2 (Lancheria da i9): rótulo do grupo de adicionais agora sai prefixado com ■, sublinhado e com capitalização original (ex.: "■ Adicionais:") em vez de CAPS sem destaque. Itens continuam em CAPS com "+ ITEM". Quando o produto tem apenas 1 grupo, o rótulo é omitido — sai só "+ ITEM" direto. Endereço de entrega agora aparece em bloco invertido (fundo preto / texto branco), igual ao nome do cliente, no recibo e no cabeçalho da comanda. Tudo isolado por company_id da i9 — demais lojas, V1, V3, TEF, PinPad, NFC-e, Multi-Pagamento e nfce-proxy continuam idênticos. Requer atualização do auto_printer.py na máquina da i9 (Configurações → Impressora → baixar/reinstalar). Versão do script: v8.32.',
  },
  {
    date: '13/06/2026',
    version: '1.21.8-beta',
    type: 'improvement',
    description: 'auto_printer.py (Lancheria da i9): prefixo dos adicionais na comanda de produção e no recibo (V1/V2 e Pedido Express) mudou de ">> " para "+ " — visual mais clean. Isolado por company_id no próprio script: outras lojas continuam imprimindo ">> ". Requer atualização do auto_printer.py na máquina da i9 (Configurações → Impressora → baixar/reinstalar). Versão do script: v8.31. Nenhuma alteração em TEF, PinPad, NFC-e, Multi-Pagamento ou recibo V3.',
  },
  {
    date: '13/06/2026',
    version: '1.21.7-beta',
    type: 'improvement',
    description: 'auto_printer.py (Lancheria da i9): recibos gerados localmente pelo script — incluindo Pedido Express e demais layouts V1/V2 — agora exibem "Pronto até: HH:MM" em destaque no cabeçalho, mesma fórmula da comanda (criação + prazo máximo − 10 min). Isolado por company_id: outras lojas que rodam o auto_printer.py NÃO sofrem nenhuma alteração. Requer atualização do auto_printer.py na máquina da i9 (baixar/reinstalar pelo Configurações → Impressora). Nenhuma alteração em TEF, PinPad, NFC-e, Multi-Pagamento ou recibo V3.',
  },
  {
    date: '13/06/2026',
    version: '1.21.6-beta',
    type: 'improvement',
    description: 'Recibo do pedido V2 (somente Lancheria da i9): adicionada a linha "Pronto até: HH:MM" em destaque logo abaixo do nome do cliente, replicando o mesmo cálculo da comanda de produção (criação + prazo estimado máximo − 10 min). Nenhuma alteração para as demais lojas, recibo V1/V3, comanda de produção, TEF, PinPad, NFC-e, Multi-Pagamento ou nfce-proxy.',
  },
  {
    date: '13/06/2026',
    version: '1.21.5-beta',
    type: 'improvement',
    description: 'Comanda de produção V2 e recibo V3 (somente Lancheria da i9): removida a linha redundante "Criado em" — a data/hora já aparece no cabeçalho. Logo abaixo da data/hora agora sai "Pronto até: HH:MM" em destaque. Cálculo continua usando o prazo estimado configurado em WhatsApp (máximo − 10 min). Nenhuma alteração para as demais lojas, layout V1, TEF, PinPad, NFC-e, Multi-Pagamento ou nfce-proxy.',
  },
  {
    date: '13/06/2026',
    version: '1.21.4-beta',
    type: 'improvement',
    description: 'Comanda de produção V2 (somente Lancheria da i9) — os adicionais agora saem agrupados pelo nome do grupo (ex.: "SABORES:", "BORDAS:", "MOLHOS:") em vez de uma lista única misturada, igual ao que já aparece no card do pedido na tela. Pedidos antigos ou sem grupos estruturados continuam saindo no formato anterior do V2 (lista plana com ">>"). Nenhuma alteração nas demais lojas, nos layouts V1/V3, no recibo do cliente, em TEF, PinPad, NFC-e ou Multi-Pagamento.',
  },
  {
    date: '13/06/2026',
    version: '1.21.3-beta',
    type: 'fix',
    description: 'Correção operacional (Lancheria da i9): o backend já estava gerando a fila nova em V2, mas o computador da loja ainda podia estar com um printer.py antigo (v5.x) em modo "piloto i9", que recriava o recibo direto no layout V3. O printer.py baixável agora sai como v8.30, grava também o layout atual selecionado (V1/V2/V3) e reforça que V3 só é usado quando print_layout="v3" — nunca mais por slug/company_id da I9. Configurações → Impressora agora mostra o layout ativo e avisa para substituir o printer.py antigo em C:\\ComandaTech quando a loja ainda estiver imprimindo V3 com V2 selecionado. TEF, PinPad, NFC-e, Multi-Pagamento, nfce-proxy e os desenhos visuais dos layouts não foram tocados.',
  },
  {
    date: '13/06/2026',
    version: '1.21.2-beta',
    type: 'fix',
    description: 'Correção (Lancheria da i9): o seletor "Layout de Impressão" (V1/V2/V3) das Configurações não estava sendo respeitado — o recibo do PDV V2 / Pedido Express / Cobrança caía sempre em V3 por causa de uma trava antiga por company_id. Agora escolher V2 imprime V2, escolher V3 imprime V3. A comanda de produção do PDV V2 (balcão/online) também passou a respeitar o print_layout salvo (antes caía sempre em V1). Pedido Express, cardápio público e MesaQR já passavam corretamente — sem mudança visual nos layouts em si. NFC-e, TEF v1.0/v1.1/v1.2-beta, PinPad, runMultiPayment, OrderCardChargeDialog e nfce-proxy não foram tocados.',
  },
  {
    date: '13/06/2026',
    version: '1.21.1-beta',
    type: 'improvement',
    description: 'Impressão V3 (Lancheria da i9) — comanda de produção e recibo agora mostram os adicionais SEPARADOS POR GRUPO, com o rótulo do grupo em negrito (igual ao que já aparece no card do pedido). Ex.: "Sabores da sua Pizza: CAMARÃO R$12,00, FILÉ R$8,00" em uma linha e "Borda: Chocolate R$10,00" em outra. Aplicado nas 3 origens (cardápio público, MesaQR e Pedido Express) e o recibo do PDV V2 (import de comanda/mesa) herda a correção automaticamente. Rollout ISOLADO por company_id — só a Lancheria da i9 recebe; Margen, Império, Bon Appetit, Rei do Açaí, Scubidão e Vânia continuam exatamente como estavam até validação manual. Layouts V1 e V2 e fluxos de NFC-e/TEF/PinPad/Multi-Pagamento não foram tocados.',
  },
  {
    date: '09/06/2026',
    version: '1.18.0-beta',
    type: 'feature',
    description: 'Frente de Caixa (módulo Mercado) — ajustes por item estilo Gweb. Clique com o botão direito sobre qualquer linha do carrinho abre um menu de contexto com "Alterar preço" (atalho Home) e "Editar detalhes" (atalho Ctrl+D). Os atalhos agem sobre o último item tocado. Novo modal "Alteração no preço do item" com 3 modos selecionáveis por hotkey: Desconto (−), Alteração no valor unitário (=) e Acréscimo (+) — tudo por linha, separado do desconto/acréscimo da venda toda. Novo modal "Editar detalhes" (aba IDENTIFICAÇÃO — aba ADICIONAIS ainda não disponível) edita quantidade, valor unitário e desconto da linha, mostra Código/GTIN, Quantidade convertida e Valor total recalculado em tempo real; botão REMOVER (vermelho) descarta a linha. Cada linha do carrinho passa a mostrar o preço efetivo com o original riscado (quando houver override) e chips "− R$ X,XX desc." / "+ R$ Y,YY acr." separados. Persistência: ajustes vão para notes da venda como linhas próprias ("Item N PRODUTO: preço A → B", "Item N PRODUTO: desconto R$ X", "Item N PRODUTO: acréscimo R$ Y") e o unit_price gravado em pdv_sale_items reflete o valor efetivo da linha. Nada de PDV V2, OrderCardChargeDialog, Pedido Express, TEF v1.0/v1.1/v1.2-beta, Multi-Pagamento v1.6/v1.7, NFC-e ou impressão foi tocado.',
  },
  {
    date: '09/06/2026',
    version: '1.17.0-beta',
    type: 'feature',
    description: 'Frente de Caixa (módulo Mercado) — nova tela "Finalizando venda" inspirada no PDV do Gweb, em 2 colunas: resumo financeiro (produtos, desconto, acréscimo, total geral) à esquerda e wizard de 3 etapas à direita. Etapa 1 — Pagamentos: multi-pagamento nativo com todas as formas ativas do canal PDV, cada uma com atalho de letra (A, B, C, D…) para focar o campo de valor; Enter no campo vazio preenche o saldo restante; contador "Pagamentos / Falta" em tempo real ("Falta" em vermelho enquanto > 0). SALVAR só habilita quando Falta = 0. Botão "Desconto/Acréscimo (Home)" abre painel inline em R$ e recalcula o total na hora. Etapa 2 — Cliente (opcional, Ctrl+2): nome, telefone e CPF avulsos. Etapa 3 — Informações adicionais (opcional, Ctrl+3): observação livre. TEF integrado via runMultiPayment (v1.6) — linhas TEF disparam o PinPad com estorno automático em recusa parcial. Atalhos globais: Ctrl+1/2/3 navega entre etapas, Home abre Desconto/Acréscimo, Esc fecha (com confirmação se houver valor alocado). NFC-e ainda NÃO é emitida automaticamente nesta tela (planejada para versão futura). Nada de PDV V2, OrderCardChargeDialog, Pedido Express, PDVV2PaymentDialog ou PDVV2MultiPaymentDialog foi tocado — o checkout vive isolado em src/components/frente-caixa/FrenteCaixaCheckoutDialog.tsx e só é alcançável quando o módulo Mercado está ativo.',
  },
  {
    date: '09/06/2026',
    version: '1.16.0-beta',
    type: 'feature',
    description: 'Editar Pedido (Pendente/Preparando) agora permite trocar a forma de entrega e a forma de pagamento, além dos itens. Novo bloco "Entrega" alterna Retirada ↔ Entrega, captura endereço e — em lojas que cobram por bairro — mostra select com a lista cadastrada, recalculando a taxa em tempo real. Novo bloco "Forma de pagamento" lista as formas ativas, exige "Troco para R$" no Dinheiro e mostra a chave do PIX. Recibo é reimpresso automaticamente quando entrega ou pagamento mudou; comanda de produção continua só saindo quando itens mudam. Tag de auditoria em notes passa a indicar [EDITADO HH:MM: itens+entrega+pagamento]. Mensagem do WhatsApp avisa o cliente sobre a nova modalidade/taxa/pagamento. Nada de TEF (v1.0/v1.1/v1.2-beta), NFC-e, Multi-Pagamento, PDV V2 checkout, Pedido Express ou cardápio público foi alterado.',
  },
  {
    date: '06/06/2026',
    version: '1.15.1-beta',
    type: 'fix',
    description: 'Relatório de Vendas — vendas de comandas finalizadas agora deixam de aparecer como Balcão/PDV e passam a ser classificadas corretamente como Mesa (Garçom) ou Mesa QR. A identificação exibe o número da comanda e a origem mostra a mesa quando disponível, usando a venda já registrada no caixa para não duplicar faturamento. Correção isolada em Relatórios → Relatório de Vendas; PDV V2, Pedido Express, TEF, NFC-e, impressão e demais relatórios não foram alterados.',
  },
  {
    date: '03/06/2026',
    version: '1.10.1-beta',
    type: 'feature',
    description: 'Cadastro de produto para Mercado (fase 3.1) — o diálogo "Novo Produto" agora exibe o bloco "Dados de mercado" (GTIN/código de barras, SKU interno, unidade de medida, regra de tributação e controle de estoque com saldo inicial + estoque mínimo) APENAS quando o módulo Mercado está ativo. Quando "Controlar estoque" é marcado com saldo > 0, o sistema registra automaticamente um movimento do tipo "initial" em stock_movements — o produto já aparece em /estoque com saldo correto. Lojas sem o módulo Mercado não enxergam nenhuma diferença no cadastro. Nenhum fluxo de PDV V2, Pedido Express, TEF (v1.0/v1.1/v1.2-beta), Multi-Pagamento, NFC-e ou impressão foi alterado.',
  },
  {
    date: '03/06/2026',
    version: '1.10.0-beta',
    type: 'feature',
    description: 'Controle de Estoque (fase 3 do módulo Mercado) — produtos podem ter "Controle de estoque" ativado individualmente em Produtos → editar. Quando ativo, cada venda no Frente de Caixa faz baixa automática e registra o movimento. Nova tela /estoque no menu Catálogo mostra saldo de todos os produtos rastreados, com alerta de mínimo (vermelho/amarelo/verde), filtros, exportação CSV e ações de Entrada / Saída / Ajuste de inventário / Histórico completo. Nova tabela stock_movements + função SQL apply_stock_movement (no-op para produtos sem rastreio). Lojas sem o módulo Mercado não veem nada novo. Pedido Express, PDV V2, TEF, NFC-e, Multi-Pagamento e impressão NÃO foram alterados — a baixa só acontece via Frente de Caixa nesta fase.',
  },
  {
    date: '02/06/2026',
    version: '1.8.1-beta',
    type: 'improvement',
    description: 'Layout de Impressão V3 reescrito do zero para replicar fielmente o recibo térmico Agilize: cabeçalho da loja (nome, endereço, CNPJ), PED #xxx, bloco do cliente com Fones/endereço/Bairro/Ponto de referência, faixa de modalidade (TELE ENTREGA/MOTOBOY, RETIRADA, BALCÃO, MESA) em ASCII, tabela REF|DESCRICAO|VALOR com adicionais numerados, totais separados (TOTAL ITENS / FRETE / TOTAL GERAL), bloco PAGAMENTO/TROCO, COD/Criado em/Impresso em e faixa PREVISTO. Fonte mais fina (Lucida Console 8-11pt). Aplicado tanto no auto_printer.py quanto no PDV V2. Layouts V1 e V2 NÃO foram tocados — apenas lojas com V3 ativo enxergam a mudança. Nenhum fluxo TEF/NFC-e/Multi-Pagamento foi alterado.',
  },
  {
    date: '02/06/2026',
    version: '1.8.0-beta',
    type: 'feature',
    description: 'Layout de Impressão V3 (beta) — disponível em Configurações → Impressão → Layout de Impressão (Admin Master). Comanda de produção V3 com cabeçalho PEDIDO gigante, separadores ASCII, faixa de tipo (ENTREGA/RETIRADA/MESA/BALCÃO) em destaque e bloco "Pronto até" com moldura. Recibo V3 no auto_printer.py com PED #, totais destacados e badge de Entrega/Retirada. Os layouts V1 e V2 NÃO foram alterados — lojas que não escolherem V3 manualmente continuam exatamente como estão. Nenhum fluxo de TEF, NFC-e, PDV V2 ou Multi-Pagamento foi alterado.',
  },
  {
    date: '31/05/2026',
    version: '1.32.7',
    type: 'improvement',
    description: 'Impressão automática v8.29 — após validação na Lancheria da I9, a margem segura anti-corte de bordas (margem horizontal maior e redução de colunas) foi liberada para TODAS as lojas. A comanda de produção deixa de cortar caracteres mais largos (M, W, %, acentos) na cabeça térmica em qualquer impressora 58/80mm. Necessário rebaixar o printer.py em Configurações → Impressora → Baixar printer.py. Nenhum outro fluxo foi alterado.',
  },
  {
    date: '31/05/2026',
    version: '1.32.6',
    type: 'fix',
    description: 'Impressão automática v8.28 — corrigida a ativação real da margem segura na Lancheria da I9. A comanda de produção agora passa a reconhecer o ID da loja após resolver o slug, aplicando o modo anti-corte de bordas apenas nessa loja piloto. Demais lojas e fluxos TEF/PinPad permanecem inalterados.',
  },
  {
    date: '31/05/2026',
    version: '1.32.5',
    type: 'fix',
    description: 'Pedido Express — Pagamento parcial agora aparece para todas as lojas (antes só funcionava na Lancheria I9). Ao reabrir um pedido em aberto, itens já pagos ficam marcados como "PAGO" e bloqueados para nova cobrança, e o botão de divisão por itens fica disponível. O aviso de retomada do pedido também mostra o saldo restante (Já pago / Saldo). Nenhum fluxo de TEF, NFC-e ou pedido normal foi alterado.',
  },
  {
    date: '14/05/2026',
    version: '1.32.4',
    type: 'fix',
    description: 'PDV V2 / TEF — Estendida a correção do conflito visual entre o comprovante TEF e o aviso "Emitindo NFC-e…" para os fluxos de Pedido Express e Cobrança de pedido do cardápio, além do fluxo de comanda. Na Lancheria da I9, o prompt de impressão TEF agora fica acima de qualquer camada de NFC-e e os avisos de emissão não bloqueiam cliques nos botões do comprovante.',
  },
  {
    date: '14/05/2026',
    version: '1.32.3',
    type: 'fix',
    description: 'PDV V2 / TEF — Corrigido conflito visual em que o overlay "Emitindo NFC-e…" cobria o pop-up de impressão do comprovante TEF, impedindo que o operador clicasse nas opções de via. Agora, na Lancheria da I9: o aviso de emissão da NFC-e vira um indicador discreto no canto inferior direito (não bloqueia mais a tela), e o pop-up pós-venda da NFC-e só abre depois que o operador escolhe imprimir/cancelar o comprovante TEF. Nenhum fluxo TEF/NFC-e foi alterado — apenas a ordem de exibição.',
  },
  {
    date: '13/05/2026',
    version: '1.32.2',
    type: 'fix',
    description: 'Fiscal/NFC-e — Ajuste piloto na Lancheria da I9 para enviar a forma de pagamento TEF também no formato fiscal `formas_pagamento`, evitando que notas de débito/crédito/PIX sejam geradas como Dinheiro no portal da SEFAZ. O fluxo TEF/PinPad não foi alterado; a mudança fica isolada na emissão da NFC-e da loja piloto até validação.',
  },
  {
    date: '13/05/2026',
    version: '1.32.1',
    type: 'improvement',
    description: 'TEF — A impressão automática do comprovante agora pergunta antes. Após cada venda TEF aprovada, abre um modal rápido com 3 opções: "Ambas as vias (Estabelecimento + Cliente)", "Só via do Estabelecimento" e "Não imprimir agora". A opção pré-marcada vem da configuração definida em Configurações → Impressão. A reimpressão manual pelo card do pedido continua disponível normalmente. Ajuste exclusivo da Lancheria da I9.',
  },
  {
    date: '13/05/2026',
    version: '1.32.0',
    type: 'feature',
    description: 'TEF — Impressão automática do comprovante (1ª via). Logo após cada venda TEF aprovada (PinPad) no PDV V2 ou Pedido Express, o comprovante é impresso automaticamente. Em Configurações → Impressão, há um seletor com 3 opções: "Ambas as vias (Estabelecimento + Cliente)" — padrão, imprime 2 vias; "Somente via do Estabelecimento" — imprime 1 via para arquivo no caixa; "Não imprimir automaticamente" — mantém apenas a reimpressão manual. A reimpressão manual (2ª via) continua funcionando exatamente como antes nos cards de pedido. Em rollout inicial APENAS na Lancheria da I9 — para liberar em outras lojas, validamos primeiro e expandimos a allow-list.',
  },
  {
    date: '13/05/2026',
    version: '1.31.0',
    type: 'feature',
    description: 'PDV V2 — Rachar item entre pessoas no checkout. No modo "Itens selecionados" (cobrança parcial de comanda), agora aparece um ícone de divisão (⎇) ao lado de cada item para rachar aquele item entre N pessoas e cobrar M frações na hora. Exemplo: refrigerante de R$ 15,00 dividido entre 2 pessoas → cobra-se R$ 7,50 do primeiro pagador, e a outra metade fica disponível para o próximo. Na NFC-e, a fração sai como o produto real (com NCM/CFOP/CSOSN próprios), apenas com quantidade fracionária — sem item sintético. Disponível inicialmente apenas na Lancheria da I9.',
  },
  {
    date: '12/05/2026',
    version: '1.30.0',
    type: 'feature',
    description: 'Novo "Relatório de Caixa" no menu Relatórios. Lista todos os caixas agrupados por dia, com horário de abertura/fechamento, operador, valor de abertura, esperado, fechado e diferença. Ao expandir, exibe o mesmo detalhamento do fechamento de caixa (vendas por origem × forma de pagamento e totais consolidados por forma) e permite reimprimir o relatório detalhado em 58/80mm. Filtro por período. Em rollout inicial na Lancheria da I9.',
  },
  {
    date: '08/05/2026',
    version: '1.29.0',
    type: 'feature',
    description: 'Novo módulo "Cardápio de Mesa (QR Code)". Permite gerar um QR Code único para a loja que, ao ser escaneado pelo cliente, abre um cardápio enxuto com apenas os produtos marcados como "Item de mesa/garçom". O cliente informa o número da mesa, monta o pedido e envia direto para a cozinha — entra automaticamente no Garçom/PDV V2 como pedido de mesa, com nome "Mesa X". Se a mesa já estiver com comanda aberta, os itens são adicionados à comanda existente. Não exige cadastro nem login do cliente. Habilitável por loja via toggle "Cardápio de Mesa (QR)" no painel Super Admin → Módulos. Em testes inicialmente na Lancheria da I9. Após habilitar, o link e QR Code para impressão aparecem em Configurações → Mesas.',
  },
  {
    date: '07/05/2026',
    version: '1.28.2',
    type: 'improvement',
    description: 'PDV V2: para pedidos de retirada, o botão "Entregar" agora é escondido até que a cobrança seja realizada — exibindo apenas o botão "Cobrar". Aplicado inicialmente para a Lancheria da I9.',
  },
  {
    date: '07/05/2026',
    version: '1.28.1',
    type: 'improvement',
    description: 'PDV V2: pedidos com status "Entregue" agora saem automaticamente do dashboard do PDV e ficam visíveis apenas no menu Pedidos. Aplicado inicialmente para a Lancheria da I9.',
  },
  {
    date: '07/05/2026',
    version: '1.28.0',
    type: 'feature',
    description: 'Rollout geral: todas as funcionalidades que eram exclusivas da Lancheria da I9 agora estão disponíveis para TODA a base de clientes. Isso inclui: Pedido Express com todas as formas de pagamento e atalho "Cliente Loja", checkout parcial (selecionar itens para pagar), divisão de conta (split por pessoa), máscara de moeda em tempo real nos campos de valor, fluxo fiscal sequencial (CPF → NFC-e → Impressão), cobrança TEF antes dos pop-ups, botão "Cobrar" nos cards de pedidos online, navegador de categorias com fotos no PDV, controle de quantidade nos adicionais (maxQuantityPerItem), campos fiscais extras (Código, GTIN, Unidade) no cadastro de produtos, tempo estimado de preparo nas impressões/garçom, e importação de comanda com valor restante.',
  },
  {
    date: '28/04/2026',
    version: '1.27.2',
    type: 'improvement',
    description: 'Performance e manutenção do banco de dados. Adicionados índices internos nas principais tabelas (pedidos, itens, produtos, opcionais, vendas PDV, comandas e mensagens WhatsApp) — listagens, dashboard e relatórios passam a responder mais rápido conforme a base cresce. Criada também rotina automática diária às 03:00 (horário de Brasília) que limpa logs antigos de notificações WhatsApp com mais de 90 dias (boas-vindas, status de pedido, etc.) — não afeta conversas reais com clientes nem qualquer dado de pedido, fiscal ou TEF. Mudanças invisíveis para o lojista, sem downtime e sem alteração de comportamento.',
  },
  {
    date: '24/04/2026',
    version: '1.27.1',
    type: 'improvement',
    description: 'Migração concluída para a nova infraestrutura em comandatech.com.br. Todos os links automáticos (mensagens de WhatsApp, follow-up pós-venda, campanhas de vendas, cardápio compartilhado) agora apontam para o novo domínio app.comandatech.com.br. As metatags de compartilhamento social (Open Graph, Twitter) também foram atualizadas. Deploys agora são automáticos via GitHub Actions — qualquer alteração no código vai pro ar em ~2 minutos. Lojistas e clientes não precisam fazer nada: o domínio antigo continua redirecionando automaticamente.',
  },
  {
    date: '24/04/2026',
    version: '1.27.0',
    type: 'feature',
    description: 'Novo domínio "comandatech.com.br" com endereço próprio para cada loja. Cada estabelecimento ganhou automaticamente um subdomínio limpo no formato {nomedaloja}.comandatech.com.br (ex: lancheriadai9.comandatech.com.br) — sem precisar fazer nada. Os QR codes, links impressos e mensagens antigas no domínio appcomandatech.agilizeerp.com.br continuam funcionando 100% normais e passam a redirecionar automaticamente para o endereço novo da loja, sem quebra. O painel administrativo (login, PDV, pedidos, configurações) ficou em app.comandatech.com.br. Para personalizar o endereço da sua loja, vá em Configurações → Geral → "Endereço da sua loja (Comanda Tech)" — apenas letras minúsculas e números.',
  },
  {
    date: '21/04/2026',
    version: '1.26.26',
    type: 'feature',
    description: 'Impressão da descrição do produto liberada para TODAS as lojas. O toggle "Imprimir descrição" volta a aparecer na tela de Categorias para qualquer loja — quando ligado, a descrição do produto sai impressa tanto no recibo do cliente (via marcador [DESC] no auto_printer) quanto na comanda de produção. Antes era exclusivo da Lancheria da i9.',
  },
  {
    date: '17/04/2026',
    version: '1.26.25',
    type: 'feature',
    description: 'Visibilidade granular de itens no Cardápio Online vs PDV: produtos, categorias e subcategorias agora possuem toggles independentes "Item de Cardápio" e "Item de PDV". Em Produtos, o cadastro/edição ganhou o switch "Item de Cardápio" (já existia "Item de PDV") — desmarcando, o produto desaparece do cardápio público mas continua disponível no PDV. Em Categorias e Subcategorias, há dois novos botões em cada linha: 👁️ controla a visibilidade no cardápio online e "PDV" controla no PDV; ocultando uma categoria do cardápio, todos os seus produtos somem do cardápio (mesma lógica para PDV). Por padrão tudo continua visível em ambos os canais para não impactar lojas existentes.',
  },
  {
    date: '17/04/2026',
    version: '1.26.24',
    type: 'feature',
    description: 'Formas de pagamento agora são separadas por canal: a tela de "Formas de Pagamento" passou a ter três abas (Cardápio Online, PDV e Pedido Express). Cada canal mantém sua própria lista, então é possível, por exemplo, oferecer apenas PIX e Dinheiro no Cardápio Online e habilitar Cartão de Crédito/Débito apenas no PDV. As formas já cadastradas foram automaticamente vinculadas ao Cardápio Online; basta recadastrar (ou usar os atalhos rápidos) nas abas PDV e Pedido Express conforme a necessidade. Integrações TEF (PinPad / SmartPOS) continuam disponíveis somente na aba PDV.',
  },
  {
    date: '17/04/2026',
    version: '1.26.23',
    type: 'feature',
    description: 'Novo botão "Ações da licença" no detalhe da loja (disponível para Admin Master e Revendedores). Inclui três opções: (1) Trava da revenda — bloqueia o acesso do lojista imediatamente exigindo motivo e mensagem opcional, com possibilidade de liberar depois; (2) Editar licença — permite atualizar nome, CNPJ, telefone, e-mail, endereço e o dia de vencimento das próximas faturas (faturas já geradas não são alteradas); (3) Cancelar licença — pede confirmação dupla ("Não cancelar licença" / "Sim, quero cancelar") e marca a empresa como cancelada, parando a geração de faturas e bloqueando acesso. Quando o lojista tenta entrar em uma loja travada, vê o motivo informado pelo revendedor e botão de WhatsApp para regularizar.',
  },
  {
    date: '17/04/2026',
    version: '1.26.22',
    type: 'feature',
    description: 'Faturamento de revendedores reformulado: removidas as opções "Plano" e "Trial" das lojas (cobrança agora é apenas via faturas mensais). A aba Financeiro saiu do menu e foi embutida em cada loja — clicando em "Faturas" na lista de Lojas o revendedor vê o histórico, gera cobranças Asaas e edita valores. Revendedores agora cadastram novas lojas com o mesmo formulário do Admin Master (incluindo login e senha), e a loja já fica vinculada automaticamente ao revendedor logado. Vencimento padrão das faturas alterado para dia 20. Novo botão "Gerar Faturas" no topo da página Lojas faz backfill retroativo: para cada loja ativa o sistema cria a fatura proporcional do mês de ativação (vencimento no mês seguinte) e todas as faturas cheias subsequentes até o mês corrente. Geração mensal automática agendada para o dia 1 de cada mês via cron.',
  },
  {
    date: '17/04/2026',
    version: '1.26.20',
    type: 'feature',
    description: 'Faturas individuais por loja: cada loja vinculada a um revendedor agora gera sua própria fatura mensal (não mais uma fatura agregada). O painel Financeiro do revendedor lista as lojas com status (Em dia / Aberta / Vencida / Bloqueada) e ao clicar abre a tela de detalhes estilo Gdoor com dados da licença, plano, contato e histórico completo de mensalidades. Bloqueio automático: 3 dias após o vencimento sem pagamento, a loja é suspensa e o usuário vê uma tela de bloqueio com botão direto para falar com o revendedor no WhatsApp; ao quitar a fatura, o acesso é restaurado automaticamente. Geração e cobrança rodam por cron (mensal no dia 1 às 03h e processamento diário às 08h).',
  },
  {
    date: '17/04/2026',
    version: '1.26.19',
    type: 'feature',
    description: 'Faturas dos revendedores agora são editáveis pelo Super Admin (via "Acessar painel" → Financeiro → ✏️). É possível alterar valor, dias e descrição de cada item, adicionar/remover linhas, mudar vencimento e status, ou substituir o total manualmente. O cálculo proporcional ao vincular lojas existentes passou a usar a data de ativação do plano: lojas ativadas antes do mês cobram mês cheio; ativadas dentro do mês cobram apenas os dias restantes desde a ativação.',
  },
  {
    date: '17/04/2026',
    version: '1.26.18',
    type: 'feature',
    description: 'Botão "Acessar painel" do revendedor agora está funcional. O Super Admin entra no portal de qualquer revendedor (Home, Lojas, Financeiro, Configurações) sem precisar de senha, com banner âmbar de "Painel do Revendedor" identificando a sessão e botão para sair a qualquer momento. O botão fica visível apenas para revendedores que já possuem login criado.',
  },
  {
    date: '17/04/2026',
    version: '1.26.17',
    type: 'feature',
    description: 'Super Admin agora pode vincular lojas já cadastradas a um revendedor pelo botão "Vincular lojas" na lista de revendedores. O sistema mostra apenas lojas sem revendedor atual, permite seleção múltipla com busca e adiciona automaticamente a mensalidade proporcional aos dias restantes do mês na fatura do revendedor (sem cobrar taxa de ativação).',
  },
  {
    date: '17/04/2026',
    version: '1.26.16',
    type: 'feature',
    description: 'Revendedores já cadastrados sem login agora exibem o botão "Criar acesso" na lista. O super admin define a senha e o sistema cria o usuário (ou atualiza a senha caso o e-mail já esteja registrado), liberando o acesso imediato ao portal.',
  },
  {
    date: '17/04/2026',
    version: '1.26.15',
    type: 'feature',
    description: 'Cadastro de revendedor agora cria automaticamente o login de acesso ao portal. O super admin define a senha inicial no formulário e o revendedor já pode entrar usando o e-mail do responsável. Validação de campos obrigatórios passou a exibir aviso visível em toast.',
  },
  {
    date: '17/04/2026',
    version: '1.26.14',
    type: 'improvement',
    description: 'Impressão automática v8.24: modo compacto liberado para TODAS as lojas que utilizam o layout v2. Espaçamento entre linhas reduzido em 15%, margens superior/inferior pela metade e rodapé final encurtado, gerando ~25% de economia de papel sem perda de legibilidade.',
  },
  {
    date: '17/04/2026',
    version: '1.26.13',
    type: 'fix',
    description: 'Impressão automática v8.23: corrigido o modo compacto v2 que não estava sendo aplicado na Lancheria da i9. A variável global COMPANY_ID agora é populada corretamente após a resolução do slug, ativando a economia de papel (~25%) prevista no v8.22.',
  },
  {
    date: '17/04/2026',
    version: '1.26.12',
    type: 'improvement',
    description: 'Impressão automática v8.22: modo compacto exclusivo para a Lancheria da i9 no layout v2 — espaçamento entre linhas reduzido em 15%, margens superior/inferior reduzidas pela metade e rodapé final encurtado. Economia estimada de ~25% de papel sem perda de legibilidade.',
  },
  {
    date: '17/04/2026',
    version: '1.26.11',
    type: 'fix',
    description: 'Impressão automática v8.21: removida a duplicidade da forma de pagamento na impressão. Pagamento, troco e chave PIX agora aparecem apenas no cabeçalho — o bloco "Obs:" não repete mais essas informações (e some quando não há observação real do cliente).',
  },
  {
    date: '17/04/2026',
    version: '1.26.10',
    type: 'fix',
    description: 'Impressão automática v8.20: pedidos criados pelo Pedido Express agora aparecem corretamente como "⚡ PEDIDO EXPRESS" no cabeçalho da impressão (antes eram impressos como "📱 CARDÁPIO ONLINE"). Detecção feita via marcador interno [EXPRESS] nas observações.',
  },
  {
    date: '17/04/2026',
    version: '1.26.9',
    type: 'fix',
    description: 'Impressão automática v8.19: corrigida a caixa do cabeçalho que não saía no pedido principal e eliminadas as folhas em branco extras. A página só é iniciada quando há conteúdo real para imprimir e a margem inferior de corte não força mais nova página.',
  },
  {
    date: '16/04/2026',
    version: '1.26.8',
    type: 'fix',
    description: 'Rei do Açaí: a comanda de produção do cardápio online volta a sair com os acompanhamentos/adicionais escolhidos, preservando o nome completo do item enviado para impressão.',
  },
  {
    date: '15/04/2026',
    version: '1.26.7',
    type: 'fix',
    description: 'Impressão automática v7.0: restaurado método original do domingo (webbrowser.open + window.print) que funcionava corretamente. Adicionada fila de impressão para mesas. Sem mudanças experimentais.',
  },
  {
    date: '15/04/2026',
    version: '1.26.6',
    type: 'fix',
    description: 'Impressão automática v6.2: headless PDF volta como método principal (rundll32 retornava sucesso falso). Cadeia de impressão: PDF→PowerShell silencioso→SumatraPDF→os.startfile. Scripts removidos do HTML.',
  },
  {
    date: '15/04/2026',
    version: '1.26.5',
    type: 'fix',
    description: 'Impressão automática v6.1: corrigido problema que abria o navegador e imprimia papel gigante. Agora usa rundll32 silencioso como principal, fallback com PDF + PowerShell oculto. Scripts de impressão removidos do HTML. Tamanho 58mm/80mm respeitado.',
  },
  {
    date: '15/04/2026',
    version: '1.26.4',
    type: 'fix',
    description: 'Impressão automática v6.0: corrigida ordem dos métodos — headless PDF agora é o principal, rundll32 apenas como fallback. Resolve problema de impressões que não saíam.',
  },
  {
    date: '15/04/2026',
    version: '1.26.3',
    type: 'improvement',
    description: 'Impressão automática v5.9: modo silencioso (sem abrir navegador no PC) aplicado para todas as lojas da base, não apenas piloto. Impressão de mesas e cardápio mantida sem alterações.',
  },
  {
    date: '15/04/2026',
    version: '1.26.2',
    type: 'fix',
    description: 'Impressão local (piloto Lancheria da i9): nova tentativa silenciosa nativa do Windows para HTML antes do modo headless, além de remover logs DEBUG e pontinhos do terminal preto.',
  },
  {
    date: '15/04/2026',
    version: '1.26.1',
    type: 'fix',
    description: 'Impressão local (piloto Lancheria da i9): removido o fallback que abria o navegador no PC quando a impressão silenciosa falhava; agora o script tenta somente o fluxo silencioso e registra erro no log.',
  },
  {
    date: '10/04/2026',
    version: '1.26.0',
    type: 'feature',
    description: 'Pedido Express, badges de Aberto/Fechado, tempo estimado e mensagem automática de confirmação agora disponíveis para todas as lojas (antes exclusivo da Lancheria da I9).',
  },
  {
    date: '10/04/2026',
    version: '1.25.1',
    type: 'fix',
    description: 'Persistência do estado de confirmação de pedidos no banco de dados — o botão "Confirmar" não reseta mais ao recarregar a página, evitando envio duplicado de mensagens WhatsApp.',
  },
  {
    date: '10/04/2026',
    version: '1.25.0',
    type: 'feature',
    description: 'Pedido Express (Lancheria da I9): novo fluxo de pedido em 5 etapas — telefone com busca automática de cliente, nome, seleção de produtos com adicionais, tipo de entrega (com endereço) e forma de pagamento. Envio automático da chave PIX via WhatsApp quando selecionado.',
  },
  {
    date: '10/04/2026',
    version: '1.24.0',
    type: 'feature',
    description: 'Fluxo Confirmar → Preparar: botão "Preparar" começa desabilitado até clicar em "Confirmar". Após confirmação, "Confirmar" fica cinza e "Preparar" fica ativo em vermelho.',
  },
  {
    date: '10/04/2026',
    version: '1.24.0',
    type: 'feature',
    description: 'Adicionais agrupados no pedido: itens extras agora aparecem separados por nome do grupo (ex: "Frutas: Manga, Abacaxi"), com preços individuais para itens pagos.',
  },
  {
    date: '10/04/2026',
    version: '1.24.0',
    type: 'improvement',
    description: 'Cards de pedido enriquecidos: exibição de método de pagamento (💳), modalidade (🛵 Entrega / 🤲 Retirada), troco (💵), e observações por item.',
  },
  {
    date: '10/04/2026',
    version: '1.23.0',
    type: 'improvement',
    description: 'Tooltips informativos em ações de produtos, categorias e grupos de opcionais para facilitar o uso do painel.',
  },
  {
    date: '09/04/2026',
    version: '1.22.0',
    type: 'feature',
    description: 'Badges de status no cardápio: exibição de "Aberto/Fechado" e tempo estimado de entrega no topo do cardápio público.',
  },
  {
    date: '09/04/2026',
    version: '1.22.0',
    type: 'feature',
    description: 'Data de nascimento obrigatória no checkout para todos os clientes, com máscara DD/MM/YYYY.',
  },
  {
    date: '09/04/2026',
    version: '1.22.0',
    type: 'improvement',
    description: 'Bordas dos campos de input do cardápio agora acompanham a cor primária da marca configurada.',
  },
  {
    date: '08/04/2026',
    version: '1.21.0',
    type: 'feature',
    description: 'Seção de destaques no cardápio: slideshow com produtos marcados como "Novidade", nome personalizável (Novidades, Destaques, Mais pedidos, Em alta) nas configurações.',
  },
  {
    date: '08/04/2026',
    version: '1.21.0',
    type: 'feature',
    description: 'Seletor de cor do botão do cardápio nas configurações de layout, aplicado em todo o fluxo de checkout.',
  },
  {
    date: '08/04/2026',
    version: '1.21.0',
    type: 'feature',
    description: 'CNPJ da empresa: novo campo nas configurações gerais.',
  },
  {
    date: '08/04/2026',
    version: '1.21.0',
    type: 'feature',
    description: 'Endereço estruturado da empresa: campos separados para Rua, Número, Bairro, Complemento e Ponto de Referência.',
  },
  {
    date: '08/04/2026',
    version: '1.21.0',
    type: 'feature',
    description: 'Flag "Novidade" nos produtos: toggle estrela para marcar itens que aparecem no slideshow de destaques.',
  },
  {
    date: '08/04/2026',
    version: '1.21.0',
    type: 'feature',
    description: 'Categorias animadas: opção de animação nos ícones/imagens das categorias no cardápio.',
  },
  {
    date: '08/04/2026',
    version: '1.21.0',
    type: 'improvement',
    description: 'Banner do estabelecimento com efeito Ken Burns (zoom suave) no cardápio V2.',
  },
  {
    date: '08/04/2026',
    version: '1.21.0',
    type: 'improvement',
    description: 'Templates do WhatsApp com formatação em negrito e espaçamento melhorado.',
  },
  {
    date: '06/04/2026',
    version: '1.20.0',
    type: 'feature',
    description: 'Troco para dinheiro: campo no checkout para informar valor do troco, exibido no pedido e na mensagem WhatsApp.',
  },
  {
    date: '04/04/2026',
    version: '1.19.0',
    type: 'feature',
    description: 'Toggles de entrega e retirada: lojista pode ativar/desativar cada modalidade nas configurações.',
  },
  {
    date: '31/03/2026',
    version: '1.18.1',
    type: 'fix',
    description: 'Correção de fuso horário: todos os horários agora exibidos no fuso de São Paulo (GMT-3).',
  },
  {
    date: '28/03/2026',
    version: '1.18.0',
    type: 'feature',
    description: 'Follow-up automático por WhatsApp: mensagem enviada 30 minutos após o pedido ser finalizado.',
  },
  {
    date: '28/03/2026',
    version: '1.18.0',
    type: 'feature',
    description: 'Mensagens do WhatsApp personalizáveis: templates editáveis para confirmação, preparo, pronto e finalizado.',
  },
  {
    date: '28/03/2026',
    version: '1.18.0',
    type: 'feature',
    description: 'Botão "Confirmar" no fluxo WhatsApp: envio de mensagem de confirmação ao aceitar pedido.',
  },
  {
    date: '28/03/2026',
    version: '1.17.0',
    type: 'feature',
    description: 'Chave PIX nos métodos de pagamento: exibida automaticamente no checkout quando o cliente seleciona PIX.',
  },
  {
    date: '28/03/2026',
    version: '1.17.0',
    type: 'feature',
    description: 'Flag "Item PDV": marcar produtos que aparecem apenas no ponto de venda, não no cardápio público.',
  },
  {
    date: '27/03/2026',
    version: '1.16.0',
    type: 'feature',
    description: 'Ordenação de produtos: definir ordem de exibição dos itens dentro de cada categoria.',
  },
  {
    date: '27/03/2026',
    version: '1.16.0',
    type: 'feature',
    description: 'Duplicação de grupos de adicionais: copia grupo completo incluindo itens e associações.',
  },
  {
    date: '27/03/2026',
    version: '1.16.0',
    type: 'feature',
    description: 'Edição individual de itens do grupo opcional: alterar nome, preço e status ativo de cada item.',
  },
  {
    date: '27/03/2026',
    version: '1.16.0',
    type: 'feature',
    description: 'Sobrescrita de mín/máx por produto: cada produto pode ter limites de seleção diferentes do grupo padrão.',
  },
  {
    date: '26/03/2026',
    version: '1.15.0',
    type: 'feature',
    description: 'Campo CPF no cadastro de clientes.',
  },
  {
    date: '26/03/2026',
    version: '1.15.0',
    type: 'improvement',
    description: 'Compressão automática de imagens: fotos de produtos são comprimidas antes do upload para economizar espaço.',
  },
  {
    date: '19/03/2026',
    version: '1.14.0',
    type: 'feature',
    description: 'Wizard lateral de adicionais: navegação entre grupos por rolagem horizontal passo a passo, configurável por empresa.',
  },
  {
    date: '18/03/2026',
    version: '1.13.0',
    type: 'feature',
    description: 'Diálogo "Adicionado ao Carrinho": confirmação visual ao adicionar produto com opção de continuar comprando ou ir ao carrinho.',
  },
  {
    date: '12/03/2026',
    version: '1.12.1',
    type: 'fix',
    description: 'Correção no layout do banner e sincronização de categorias com imagens.',
  },
  {
    date: '05/03/2026',
    version: '1.12.0',
    type: 'feature',
    description: 'Página de Categorias independente: gerenciamento com emoji, imagem e ordenação por categoria.',
  },
  {
    date: '05/03/2026',
    version: '1.12.0',
    type: 'feature',
    description: 'Layout visual (cards) para grupos de adicionais: exibição em grade de 3 colunas com imagens no cardápio.',
  },
  {
    date: '05/03/2026',
    version: '1.12.0',
    type: 'improvement',
    description: 'Adicionais exibidos no carrinho do cardápio com miniaturas e preços individuais.',
  },
  {
    date: '02/03/2026',
    version: '1.11.0',
    type: 'feature',
    description: 'Cardápio V2: novo layout com navegação por categorias em cards coloridos, banner do estabelecimento e imagens de fallback por categoria. Ativável em Configurações → Cardápio.',
  },
  {
    date: '27/02/2026',
    version: '1.10.1',
    type: 'fix',
    description: 'WhatsApp: cooldown de 24h para respostas automáticas — mesmo número não recebe saudação duplicada.',
  },
  {
    date: '27/02/2026',
    version: '1.10.1',
    type: 'feature',
    description: 'Notificação de sugestões implementadas: ao abrir o sistema, lojistas são notificados com um modal sobre suas sugestões concluídas.',
  },
  {
    date: '24/02/2026',
    version: '1.10.0',
    type: 'feature',
    description: 'Grupos de Adicionais: cadastro de opcionais com mínimo/máximo de seleção, vinculáveis a categorias ou produtos específicos, com importação por IA.',
  },
  {
    date: '23/02/2026',
    version: '1.9.1',
    type: 'feature',
    description: 'Geração de Documentos: card no PDV com opções "Somente Venda" e "Venda com NFC-e".',
  },
  {
    date: '23/02/2026',
    version: '1.9.1',
    type: 'feature',
    description: 'Emissão posterior de NFC-e: vendas sem nota fiscal podem ter a NFC-e gerada pelo menu de vendas do caixa.',
  },
  {
    date: '23/02/2026',
    version: '1.9.1',
    type: 'improvement',
    description: 'Monitor NFC-e: botão de reprocessar disponível para notas pendentes, rejeitadas e com erro.',
  },
  {
    date: '23/02/2026',
    version: '1.9.0',
    type: 'feature',
    description: 'Sistema de Sugestões: lojistas podem enviar ideias e acompanhar o status com previsão de entrega.',
  },
  {
    date: '23/02/2026',
    version: '1.9.0',
    type: 'feature',
    description: 'Importação de Cardápio por IA: envie uma foto ou PDF e o sistema extrai produtos, preços e categorias automaticamente.',
  },
  {
    date: '23/02/2026',
    version: '1.9.0',
    type: 'improvement',
    description: 'PDV aguarda retorno da SEFAZ antes de oferecer impressão da NFC-e.',
  },
  {
    date: '23/02/2026',
    version: '1.9.0',
    type: 'feature',
    description: 'Impressão automática no PDV: toggles para imprimir comprovante de venda e DANFE automaticamente.',
  },
  {
    date: '19/02/2026',
    version: '1.8.1',
    type: 'improvement',
    description: 'Impressão automática (script Python) com layout HTML idêntico à impressão manual, carregando tamanho da bobina configurado.',
  },
  {
    date: '18/02/2026',
    version: '1.8.0',
    type: 'fix',
    description: 'Correção completa do fluxo de emissão NFC-e: checkbox "Emitir NFC-e", vinculação sale_id e melhoria no feedback de erros.',
  },
  {
    date: '17/02/2026',
    version: '1.7.1',
    type: 'improvement',
    description: 'Ao enviar pedido pelo WhatsApp, cliente recebe toast de confirmação e retorna ao cardápio automaticamente.',
  },
  {
    date: '17/02/2026',
    version: '1.7.0',
    type: 'feature',
    description: 'Filtro por intervalo de datas nos pedidos e dashboard, com faturamento baseado em pedidos finalizados.',
  },
  {
    date: '17/02/2026',
    version: '1.7.0',
    type: 'fix',
    description: 'Cards de estatísticas atualizam em tempo real conforme pedidos avançam de etapa.',
  },
  {
    date: '17/02/2026',
    version: '1.7.0',
    type: 'feature',
    description: 'Tempo estimado de preparo configurável, enviado automaticamente ao aceitar pedido.',
  },
  {
    date: '17/02/2026',
    version: '1.7.0',
    type: 'feature',
    description: 'Página de Changelog (Novidades) adicionada ao menu lateral.',
  },
  {
    date: '17/02/2026',
    version: '1.6.1',
    type: 'fix',
    description: 'Relatórios consideram pedidos finalizados além das vendas do PDV.',
  },
  {
    date: '17/02/2026',
    version: '1.6.1',
    type: 'fix',
    description: 'Corrigido flickering ao navegar entre menus.',
  },
  {
    date: '17/02/2026',
    version: '1.6.0',
    type: 'fix',
    description: 'Isolamento de dados por empresa: pedidos, caixas, vendas e relatórios filtrados por company_id.',
  },
  {
    date: '17/02/2026',
    version: '1.6.0',
    type: 'feature',
    description: 'Códigos de pedidos alfanuméricos aleatórios (ex: A123B4).',
  },
  {
    date: '17/02/2026',
    version: '1.6.0',
    type: 'feature',
    description: 'Seleção de tamanho da bobina (58mm ou 80mm) nas configurações.',
  },
  {
    date: '17/02/2026',
    version: '1.5.0',
    type: 'feature',
    description: 'Link de avaliação do Google na mensagem de pedido finalizado via WhatsApp.',
  },
  {
    date: '17/02/2026',
    version: '1.5.0',
    type: 'fix',
    description: 'Prevenção de pedidos duplicados no cardápio (duplo clique no botão enviar).',
  },
];

const typeBadge: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  fix: { label: 'Correção', variant: 'secondary' },
  feature: { label: 'Novidade', variant: 'default' },
  improvement: { label: 'Melhoria', variant: 'outline' },
};

export default function Changelog() {
  const { company } = useAuthContext();
  const { profileText } = useCompanyProfile(company?.id);
  return (
    <AppLayout title="Novidades">
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-primary" />
              Histórico de Atualizações
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[calc(100vh-280px)]">
              <div className="space-y-4">
                {changelog.map((entry, i) => (
                  <div key={i} className="flex gap-3 pb-4 border-b last:border-0">
                    <div className="text-xs text-muted-foreground whitespace-nowrap pt-0.5 w-20 shrink-0">
                      {entry.date}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant={typeBadge[entry.type].variant} className="text-xs">
                          {typeBadge[entry.type].label}
                        </Badge>
                        <span className="text-xs text-muted-foreground">v{entry.version}</span>
                      </div>
                      <p className="text-sm">{profileText(entry.description)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}