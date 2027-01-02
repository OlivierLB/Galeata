[English](../en/editor.md) · [Français](../fr/editor.md) · [Español](../es/editor.md) · [Português (Brasil)](editor.md) · [Deutsch](../de/editor.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="écrire-et-naviguer-dans-le-code"></a>

# Escrita e navegação de código

A seção Arquivos amplia o Monaco com salvamento automático, navegação semântica, refatoração controlada e configurações por projeto. Git, execução, testes do projeto e depuração estão fora deste escopo.

<a id="préserver-le-travail"></a>

## Preservar o trabalho

O salvamento automático ocorre após um segundo sem digitação e pode ser desativado por projeto. Ctrl+S salva imediatamente. As gravações são serializadas por arquivo e protegidas pelo marcador de versão do disco. Uma resposta antiga nunca marca edições mais recentes como salvas. Uma falha de salvamento preserva o texto e não tenta salvar repetidamente o mesmo conteúdo.

Na prévia do navegador, não há tentativa de salvamento no disco: a interface exibe « Brouillon local conservé » e desativa o botão Salvar.

Os rascunhos são armazenados localmente após 300 ms sem digitação, ao sair da página e antes de abrir outro projeto. Reabrir restaura os rascunhos. Se o arquivo no disco tiver mudado, o salvamento automático é pausado. Comparar permite revisar ambas as versões; Manter minhas alterações adota explicitamente a nova versão do disco como base; Recarregar descarta as alterações locais após confirmação. Rascunhos de arquivos ausentes são mantidos para recuperação após a recriação do arquivo.

O armazenamento local deve estar disponível. Uma interrupção abrupta pode perder a digitação mais recente antes do próximo salvamento do rascunho. A prévia do navegador preserva rascunhos, mas não pode salvar na estação de trabalho.

Os arquivos abertos mantêm seu modelo, histórico de desfazer, seleção e posição de rolagem entre abas. Visualizações lado a lado compartilham um modelo. O aplicativo restaura abas, fixações, a segunda visualização e associações de linguagem. Modelos e documentos do servidor são liberados ao fechar arquivos.

<a id="comprendre-et-modifier"></a>

## Compreensão e edição de código

Ctrl+clique e F12 abra uma definição. In JavaScript/TypeScript, Ctrl+clique em um caminho de importação abre o arquivo na declaração do primeiro símbolo importado (ou da importação padrão). A resolução relativa carrega o módulo sob demanda e usa o mecanismo integrado TypeScript se o servidor externo estiver indisponível; aliases locais, extensões omitidas e arquivos de índice são suportados. Importações sem símbolos abrem o início do arquivo. O menu de contexto oferece prévia e busca de referências. Os modelos de resultados são carregados sob demanda para exibir seu conteúdo. Alt+Esquerda/Alt+Direita navegam pelos locais visitados. Ctrl+Shift+O procura símbolos no arquivo e Ctrl+T no projeto, na paleta temporária existente. Esses comandos também estão disponíveis no menu de contexto e na paleta Ctrl+P. Nenhuma barra de ferramentas adicional ocupa o editor.

O servidor pode fornecer preenchimento automático, importações, documentação, assinaturas, diagnósticos, implementações e formatação. F2 e o menu de contexto abrem Renomear; Ctrl+. exibe ações de código disponíveis. Alt+Shift+O ou o menu de contexto organizam importações. Ações com alterações de texto passam por uma prévia Antes/Depois com seleção de arquivos. O disco e os buffers são verificados novamente antes da aplicação. Versões desatualizadas, alterações sobrepostas e caminhos fora do projeto são rejeitados. Alterações são aplicadas aos buffers com suporte a desfazer e seguem a configuração de salvamento automático.

Ações de código não executam operações propostas pelo servidor de criação, movimentação ou exclusão de arquivos nem comandos arbitrários. Configurações fora do projeto não são abertas por essa integração.

<a id="recherche-et-confort"></a>

## Pesquisa e usabilidade

A pesquisa existente continua disponível por meio de Ctrl+Shift+F. Filtros e substituição adiciona padrões de inclusão e exclusão de arquivos separados por ponto e vírgula, por exemplo **/*. {ts, tsx}; src/**. A substituição é literal e diferencia maiúsculas de minúsculas, assim como a pesquisa. Carrega todas as páginas e inclui buffers modificados. Nada é substituído antes da prévia. Cada operação se limita a 100 arquivos e 8 MiB de dados da prévia; pesquisas amplas exigem filtros mais específicos.

Preferências → Editor inclui Salvamento, Leitura e digitação, Atalhos e Ferramentas de linguagem. O menu Arquivo inclui fixação, visualização lado a lado, renomeação e exclusão. A barra inferior mostra o status do arquivo ativo e oferece o seletor de linguagem compartilhado. Campos de texto são validados ao perder o foco ou pressionar Enter; valores inválidos e falhas no armazenamento são informados. Atalhos usam Ctrl, Alt, Shift e o nome da tecla (F2, F12, Space ou uma letra). As configurações são específicas de cada projeto.

Formatar ao salvar é desativado por padrão. Quando ativado, a formatação termina antes da salvamento e descarta resultados que ficaram desatualizados durante a digitação. O formatador configurado explicitamente tem prioridade, seguido pelo servidor e pelas ferramentas nativas do Monaco para JavaScript/TypeScript, JSON, CSS/SCSS/Less e HTML. As ferramentas usam a configuração do projeto.

Arquivos .editorconfig são lidos do diretório do arquivo até a raiz do projeto, com suporte a herança, root=true, unset e padrões de caminho. indent_estilo, indentação_size e tab_width configuram o modelo; end_of_linha, corte_a seguir_whitespace e insert_final_newline normalizam o texto salvo. O conteúdo permanece em UTF-8, conforme o acesso existente a arquivos.

<a id="serveurs-et-formateurs"></a>

## Servidores e formatadores

O menu Configurar servidores e formatadores armazena a configuração JSON nas preferências locais do projeto. O aplicativo não instala ferramentas automaticamente. Os comandos usam argumentos estruturados e um ambiente do host sem as variáveis do AppImage.

Exemplo:

```json
{
  "python": {
    "command": "pyright-langserver",
    "args": ["--stdio"],
    "rootMarkers": ["pyproject.toml", "pyrightconfig.json"],
    "settings": { "python": { "analysis": { "typeCheckingMode": "basic" } } },
    "formatter": { "command": "black", "args": ["--stdin-filename", "{path}", "-"] }
  }
}
```

Cada entrada aceita comando, args, rootMarkers, configurações, inicializaçãoOpções e formatação. Os formadores recebem texto no stdin e devolvem apenas texto formatado no stdout; {path} e {relativePath} substituem caminhos sem interpretação do shell. Erros deixam o buffer recuperável.

A raiz do servidor é o diretório mais próximo que contém um marcador, dentro dos limites da raiz do projeto. Os marcadores padrão incluem Cargo.toml, go.mod, pyproject.toml, pyrightconfig.json, tsconfig.json, jsconfig.json e package.json, conforme a linguagem. Subprojetos podem ter suas próprias instâncias. JavaScript e TypeScript compartilhar uma instância quando suas configurações são idênticas.

As predefinições detectam rust-analyzer, pyright-langserver, typescript-language-server, gopls, clangd, vscode-html-language-server, vscode-css-language-server, vscode-json-language-server, yaml-language-server, bash-language-server, vue-language-server, svelteserver, lua-language-server, zls, solargraph e intelephense. Qualquer linguagem reconhecida pode usar um servidor configurado explicitamente. A disponibilidade aparece em Preferências → Editor → Ferramentas de linguagem; Reiniciar ferramenta força a recriação da ferramenta na próxima solicitação.

O componente integrado TypeScript conhece apenas modelos abertos. Seus diagnósticos sintáticos continuam ativos, mas os semânticos vêm do servidor vinculado ao projeto. Isso evita falsos « module introuvable » causados pela falta de tsconfig, tipos ambientes e módulos node_no mecanismo isolado. Se não houver servidor disponível, erros semânticos do projeto não são avaliados. Esse estado é exibido em Preferências → Editor → Ferramentas de linguagem. Os recursos ativos dependem do que o servidor realmente anuncia. Os limites são oito instâncias, 128 documentos por instância, 2 MiB por documento e 8 MiB por mensagem. Solicitações expiram após oito segundos; formatadores após quinze segundos. Os processos param ao trocar de projeto ou fechar o aplicativo. Novas rotas de linguagem.* são reservadas à interface, fora de MCP.

<a id="couverture-et-vérification"></a>

## Cobertura e verificação

As primeiras cinquenta linguagens têm um exemplo de detecção e um teste de realce de sintaxe em tests/fixtures/language-samples.json. O Monaco fornece gramáticas integradas; gramáticas complementares oferecem realce léxico básico. Vue e Svelte reconhecem blocos script usando JavaScript/TypeScript, blocos de estilo CSS/SCSS/Less e expressões de template; JSX/TSX e HTML usam suas gramáticas integradas. Essa cobertura de sintaxe não garante recursos semânticos idênticos entre ecossistemas.

Os testes incluem conflitos, desfazer alterações da prévia, substituição filtrada, rascunhos órfãos, preferências, arquivos com linguagens mistas e virtualização de um arquivo de 100.000 linhas. Serviços reais de linguagem TypeScript, Python e JSON validam navegação, referências, preenchimento automático, assinaturas, símbolos, renomeação, correções de importação, diagnósticos e formatação. Outros servidores dependem da instalação e dos recursos de sua versão.

Para executar novamente os testes com servidores reais em um diretório ignorado pelo repositório :

```sh
rtk npm install --prefix src-tauri/target/lsp-validation --no-audit --no-fund --package-lock=false typescript-language-server@4.3.3 typescript@5.9.3 vscode-langservers-extracted@4.10.0 pyright@1.1.407
rtk sh scripts/build-linux-docker.sh check-languages
```

Essas dependências são usadas apenas para testes; elas não são instaladas globalmente ou incorporadas na aplicação.

<a id="matrice-des-cinquante-langages-initiaux"></a>

## Matriz das primeiras cinquenta linguagens

A coluna de servidor mostra a predefinição sugerida, sem garantir sua instalação. « Configurable » usa o mesmo protocolo que LSP e requer uma configuração explícita adaptada ao servidor selecionado. A formatação nativa está disponível para JavaScript/TypeScript ; as outras linguagens usam seu servidor ou formatador configurado.

| Língua | Exemplo testado | Realce de sintaxe | Servidor padrão |
|---|---|---|---|
| javascript | `sample.js` | Mónaco | typescript- language- server |
| digitação | `sample.ts` | Mónaco | typescript- language- server |
| piton | `sample.py` | Mónaco | servidor pyright- lang |
| java | `Sample.java` | Mónaco | Configurável |
| c | `sample.c` | Mónaco | clangd |
| cpp | `sample.cpp` | Mónaco | clangd |
| csharp | `Sample.cs` | Mónaco | Configurável |
| go | `sample.go` | Mónaco | gopls |
| rust | `sample.rs` | Mónaco | rust-analyzer |
| php | `sample.php` | Mónaco | intelefense |
| rubi | `sample.rb` | Mónaco | solargraph |
| rápido | `sample.swift` | Mónaco | Configurável |
| kotlin | `sample.kt` | Mónaco | Configurável |
| dardo | `sample.dart` | Mónaco | Configurável |
| scala | `sample.scala` | Mónaco | Configurável |
| r | `sample.r` | Mónaco | Configurável |
| júlia | `sample.jl` | Mónaco | Configurável |
| matlab | `sample.m` | Realce léxico complementar | Configurável |
| lua | `sample.lua` | Mónaco | lua-linguagem-servidor |
| perl | `sample.pl` | Mónaco | Configurável |
| shell | `sample.sh` | Mónaco | bash- language- server |
| powershell | `sample.ps1` | Mónaco | Configurável |
| sql | `sample.sql` | Mónaco | Configurável |
| objetivo-c | `sample.mm` | Mónaco | clangd |
| Groovy | `sample.groovy` | Realce léxico complementar | Configurável |
| vb | `sample.vb` | Mónaco | Configurável |
| fsharp | `sample.fs` | Mónaco | Configurável |
| clojure | `sample.clj` | Mónaco | Configurável |
| elixir | `sample.ex` | Mónaco | Configurável |
| erlang | `sample.erl` | Realce léxico complementar | Configurável |
| haskell | `sample.hs` | Realce léxico complementar | Configurável |
| ocaml | `sample.ml` | Realce léxico complementar | Configurável |
| lisp | `sample.lisp` | Realce léxico complementar | Configurável |
| esquema | `sample.scm` | Mónaco | Configurável |
| raquete | `sample.rkt` | Realce léxico complementar | Configurável |
| clojurescript | `sample.cljs` | Realce léxico complementar | Configurável |
| coffescript | `sample.coffee` | Mónaco | Configurável |
| cristal | `sample.cr` | Realce léxico complementar | Configurável |
| nim | `sample.nim` | Realce léxico complementar | Configurável |
| zig | `sample.zig` | Realce léxico complementar | zls |
| d | `sample.d` | Realce léxico complementar | Configurável |
| fortran | `sample.f90` | Realce léxico complementar | Configurável |
| cobol | `sample.cob` | Realce léxico complementar | Configurável |
| ada | `sample.adb` | Realce léxico complementar | Configurável |
| pascal | `sample.pas` | Mónaco | Configurável |
| asm | `sample.asm` | Realce léxico complementar | Configurável |
| solidez | `sample.sol` | Realce léxico complementar | Configurável |
| vhdl | `sample.vhd` | Realce léxico complementar | Configurável |
| verilog | `sample.v` | Mónaco | Configurável |
| tcl | `sample.tcl` | Mónaco | Configurável |
