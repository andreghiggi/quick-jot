# Perfil Varejo — Etapa 1

## Objetivo
Criar a opção **Perfil Varejo**, seguindo o padrão do Perfil Floricultura: ativação por empresa e comportamento centralizado. Empresas desse perfil abrem diretamente no **Frente de Caixa**, sem Dashboard de pedidos.

Esta etapa não implementa grades, variações, etiquetas nem alterações de cobrança, estoque ou emissão fiscal.

## O que será entregue

### 1. Ativação por empresa
- Adicionar **Perfil Varejo** às telas administrativas de módulos, usando o identificador `varejo` em `company_modules`.
- Começar desativado para todas as empresas; não migrar lojas de forma automática.
- Exigir o módulo **Loja / Frente de Caixa** (`mercado`) antes de ativar o perfil. Não habilitar nem desligar outros módulos silenciosamente.
- Impedir a ativação simultânea de Varejo e Floricultura na mesma empresa; explicar o conflito sem trocar o perfil automaticamente.
- Preservar as permissões administrativas existentes.

### 2. Entrada e navegação
- Após login e ao abrir `/`, encaminhar Varejo para `/frente-caixa`, mesmo que a empresa também tenha PDV V2 ativo.
- Aguardar a identificação da empresa e a resolução dos seus módulos antes de escolher a tela; evitar Dashboard momentâneo, decisões com dados de outra empresa e ciclos de redirecionamento no F5.
- Manter os destinos próprios de Super Admin, Revendedor e Garçom; no modo suporte, usar o perfil da empresa acessada.
- Se a configuração ficar incompatível — Varejo ativo sem Frente de Caixa — apresentar uma indisponibilidade clara, sem cair em Dashboard ou alternar entre rotas.

### 3. Menu do Varejo
- Colocar **Frente de Caixa** como entrada principal, sem duplicá-lo em outro grupo.
- Não apresentar Dashboard, Pedidos de restaurante, Mesas, Garçom, Cozinha, Adicionais, Combos, Cardápio e Cupons de delivery na navegação do Varejo.
- Manter Produtos, Categorias, Estoque, Clientes, Fornecedores, Compras, Caixa, Relatórios e Configurações conforme os módulos e permissões existentes; mostrar Fiscal e Financeiro apenas quando habilitados.
- Não excluir cadastros, desativar módulos ou mudar endereços públicos já existentes. Esconder um menu não substitui as verificações de acesso dos módulos.

### 4. Preservação dos outros perfis
- Restaurantes, Floriculturas e lojas que usam apenas `mercado` sem Perfil Varejo continuam com o comportamento atual.
- Nenhuma alteração em TEF/PinPad, pagamento dividido, finalização de vendas, impressão, WhatsApp, documentos fiscais ou numeração.
- Manter a identidade visual atual; nova cor, logo e link exclusivo de acesso do Varejo não fazem parte desta etapa.
- Não disponibilizar campos de grade nesta entrega. O perfil será a condição necessária para as grades na próxima etapa.

## Riscos e proteções
| Risco | Proteção |
| --- | --- |
| Frente de Caixa bloqueado porque `mercado` está desligado | Validar a dependência na ativação e tratar configurações incompatíveis sem ciclos. |
| PDV V2 ganhar prioridade sobre Varejo | Resolver o destino do perfil antes das regras operacionais antigas, mantendo estas intactas para outras lojas. |
| F5 ou troca de empresa usar módulos antigos | Resolver o perfil por identidade da empresa e testar carregamento lento e troca de contexto. Não usar indicação visual como autorização. |
| Varejo e Floricultura ativos juntos | Bloquear novas ativações conflitantes e tratar registros inconsistentes explicitamente, sem adivinhar perfil. |
| Menu mudar para restaurantes | Aplicar as novas condições somente ao Perfil Varejo confirmado e testar os cenários antigos. |
| Dependência desligada depois da ativação | Validar também o desligamento de `mercado` nas telas administrativas e manter a proteção no acesso. |

## Detalhes técnicos
- Estender os helpers centrais de perfil e `useCompanyProfile`, preservando os contratos existentes de Floricultura. Disponibilizar `isRetail` e o estado de resolução vinculado à empresa.
- Centralizar a decisão do destino inicial e as condições de navegação, reutilizando-as em `RootRedirect`, menu e verificações pertinentes. Corrigir somente os caminhos envolvidos nessa entrega.
- Reutilizar `company_modules`, os controles administrativos existentes e a autorização atual. Não criar tabela de perfis ou de variações nesta etapa.
- Verificar as restrições reais de `module_name` e os caminhos de alteração de módulos antes de implementar. Se houver necessidade de alteração de banco, aplicar a migração pelo fluxo gerenciado e espelhá-la em `deploy/sql/*_auto.sql`; não alterar empresas existentes em lote.
- Registrar as decisões estruturais em `AGENTS.md`. Preservar a versão-alvo `v1.76.0-beta`; não adicionar Novidades nesta etapa sem pedido específico.

## Validação e critérios de aceite
- Testes de regras: Varejo confirmado abre Frente de Caixa; perfil ausente/desligado preserva o destino antigo; Varejo com PDV V2 ainda abre Frente de Caixa; Varejo sem `mercado` não entra em ciclo; conflito de perfis não é aceito.
- Testar identidade: módulos pendentes e troca de empresa não podem reutilizar o perfil anterior para decidir o destino.
- Conferir pelo navegador login, `/`, F5 e navegação no Varejo; testar também restaurante, Floricultura e loja somente Mercado, incluindo modo suporte.
- Conferir menu e acesso em computador e celular, sem cobrança real, emissão fiscal, movimentação de estoque ou impressão de teste.
- Distinguir validações controladas de validação numa empresa real; não declarar esta última concluída sem acesso autorizado.

## Implantação
- Entregar primeiro o código e os resultados das verificações, mantendo o perfil desativado nas empresas.
- Não publicar nem ativar o perfil em produção automaticamente. O deploy na VPS continua sujeito à aprovação manual em **Production**.
- Ativação em empresa real fica para uma autorização posterior que identifique a loja.

## Fora desta etapa
Grades e seus códigos de barras, saldo por variação, seleção de variações no Frente de Caixa, integração fiscal de variações e todas as etapas do módulo de etiquetas.