[English](../en/tool-configuration.md) · [Français](../fr/tool-configuration.md) · [Español](../es/tool-configuration.md) · [Português (Brasil)](tool-configuration.md) · [Deutsch](../de/tool-configuration.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="configuration-des-outils-ia"></a>

# Configuração das ferramentas de AI

Página **`Outils IA`** permite visualizar e editar arquivos de configuração existentes de Codex e Claude Code. Oferece filtros por ferramenta, tipo e escopo, e um editor de texto para o arquivo-fonte. A coleta do inventário não executa comandos nem monitora pastas em segundo plano.

<a id="sources-couvertes"></a>

## Fontes abrangidas

- Codex : `CODEX_HOME` ou `~/.codex`, e `.codex` No projeto; `config.toml`, `hooks.json`, instruções, habilidades, agentes, ganchos, comandos e regras.
- Claude: `CLAUDE_CONFIG_DIR` ou `~/.claude`, e `.claude` No projeto; `settings.json`, `settings.local.json`, instruções, habilidades, agentes, ganchos, comandos e regras ; `.mcp.json` na raiz do projeto.
- Competências partilhadas: `.agents/skills` no projeto e `~/.agents/skills`.
- Plugins: fontes reconhecidas em `plugins/cache`, são somente leitura, assim como skills integradas e links de pasta que apontam para fora da origem.

Os ganchos e MCP podem aparecer nas configurações gerais. O gerenciador lista fontes existentes sem garantir que uma determinada sessão as carregue. Não calcula a configuração efetiva após mesclagem nem percorre todos os arquivos de instruções aninhados no repositório, gerencia políticas empresariais ou instala ou desinstala plugins. Criar novos arquivos continua sendo um recurso separado.

<a id="enregistrement"></a>

## Salvando

O conteúdo é carregado ao clicar, com limite de 512 KiB. JSON e TOML devem ser sintaticamente válidos antes de salvar; a própria ferramenta é responsável por validar a semântica das opções. Editar não reformata outras seções. Uma impressão digital detecta alterações externas; os salvamentos substituem o arquivo atomicamente e preservam suas permissões. As fontes são resolvidas por ID no lado nativo; caminhos arbitrários fornecidos pela interface são rejeitados.

Os rascunhos são mantidos ao navegar entre páginas. Trocar de fonte ou ferramenta, ou atualizar, exige descartar explicitamente um rascunho. Salvar não altera automaticamente uma sessão existente: inicie uma nova sessão da ferramenta para usar a configuração atualizada.

O inventário se limita a 600 arquivos, 4.000 diretórios visitados e sete níveis de aninhamento. A página indica quando o limite é atingido. O conteúdo não é enviado ao monitoramento de atividade. Métodos nativos `tools.config.*` são reservados à interface, sem adicionar uma ferramenta ao MCP.

O modo de prévia utiliza exemplos; nenhuma configuração local é alterada.

Referências de formato e escopo: [configuração Codex](https://developers.openai.com/codex/config-basic), [subagentes Codex](https://developers.openai.com/codex/subagents), [configurações Claude Code](https://code.claude.com/docs/en/settings). A disponibilidade de uma opção depende da versão instalada.
