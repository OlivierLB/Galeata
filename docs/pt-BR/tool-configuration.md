[English](../en/tool-configuration.md) · [Français](../fr/tool-configuration.md) · [Español](../es/tool-configuration.md) · [Português (Brasil)](tool-configuration.md) · [Deutsch](../de/tool-configuration.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="configuration-des-outils-ia"></a>

# Configuração da Ferramenta AI

Página **`Outils IA`** permite visualizar e editar arquivos de configuração existentes de Codex e Claude Code. Oferece um filtro por ferramenta, tipo e escopo, em seguida, um editor de texto do arquivo fonte. O inventário não executa nenhum comando e não monitora pastas em segundo plano.

<a id="sources-couvertes"></a>

## Fontes abrangidas

- Codex : `CODEX_HOME` ou `~/.codex`, e `.codex` No projeto; `config.toml`, `hooks.json`, instruções, habilidades, agentes, ganchos, comandos e regras.
- Claude: `CLAUDE_CONFIG_DIR` ou `~/.claude`, e `.claude` No projeto; `settings.json`, `settings.local.json`, instruções, habilidades, agentes, ganchos, comandos e regras; `.mcp.json` na raiz do projeto.
- Competências partilhadas: `.agents/skills` no projeto e `~/.agents/skills`.
- Plugins: fontes reconhecidas em `plugins/cache`, apresentados apenas em consulta, bem como habilidades integradas e links de arquivos que conduzem para fora de sua fonte.

Os ganchos e MCP pode ser incluído nas configurações gerais. O gerente apresenta as fontes presentes, sem garantir que uma determinada sessão as carregue. Ele não calcula a configuração real após a mesclagem, não navega todos os arquivos de instruções incorporados de repository, não gerencia políticas corporativas e não instala ou desinstala plugins. Criar novos arquivos permanece uma evolução distinta.

<a id="enregistrement"></a>

## Salvando

O carregamento do conteúdo é feito clicando, com um limite de 512 Kio. JSON e TOML devem ser válidos sixticamente antes de escrever; a validação do significado das opções permanece a da ferramenta. A edição não reforma as outras secções. Uma impressão detecta alterações externas; a escrita substitui o arquivo de forma atómica mantendo as suas permissões. As fontes são encontradas no lado nativo de seu identificador, sem aceitar o caminho arbitrário enviado pela interface.

Um rascunho permanece presente enquanto navega entre páginas. Mudar a fonte, ferramenta ou atualização requer explicitamente abandonar um rascunho. A salvamento não afeta automaticamente uma sessão já iniciada: abrir uma nova sessão da ferramenta permite que você retome suas configurações.

O inventário é limitado a 600 arquivos, 4.000 arquivos visitados e sete níveis de descida. A página indica o limite alcançado. O conteúdo não é enviado no rastreamento de atividade. Métodos nativos `tools.config.*` são reservados para a interface, sem nova ferramenta MCP.

O modo de prévia usa exemplos: nenhuma configuração local é alterada.

Referências aos formatos e gamas: [configuração Codex](https://developers.openai.com/codex/config-basic), [subagents Codex](https://developers.openai.com/codex/subagents), [configurações Claude Code](https://code.claude.com/docs/en/settings). A disponibilidade de uma opção depende da versão instalada.
