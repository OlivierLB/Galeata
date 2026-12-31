[English](../en/editor.md) · [Français](../fr/editor.md) · [Español](../es/editor.md) · [Português (Brasil)](editor.md) · [Deutsch](../de/editor.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="écrire-et-naviguer-dans-le-code"></a>

# Escreva e navegue em código

A seção de arquivos Mônaco completa com backup automático, navegação semântica, refatoração controlada e configurações de projeto. Git, lançamento, teste de projeto e depuração são independentes deste perímetro.

<a id="préserver-le-travail"></a>

## Preservar o trabalho

O backup automático é ativado após um segundo sem entrada; ele desativa pelo projeto. Ctrl+S registra imediatamente. Os scripts são serializados por arquivo e protegidos pelo selo do disco. Uma velha resposta nunca marca greves recentes como registadas. Uma falha retém o texto e não resulta em um ciclo de reteste do mesmo conteúdo.

Na prévia do navegador, nenhuma salvamento no disco é tentada: a interface indica « Brouillon local conservé » e desactivar o botão Salvar.

Os rascunhos são mantidos localmente após 300 ms sem entrar, no lançamento da página e antes de abrir outro projeto. Uma reabertura traz-nos de volta. Se o disco mudou, o backup automático é suspenso: Compare permite reler versões, Mantenha minhas alterações explicitamente adota a nova versão do disco como uma base, Reload abandona alterações locais após a confirmação. Os rascunhos cujo arquivo desapareceu são retidos para recuperação após a recriação.

Armazenamento local deve estar disponível: uma interrupção súbita pode perder os últimos hits antes da próxima salvamento do rascunho. A prévia do navegador mantém os rascunhos, mas não consegue escrever na publicação.

Os arquivos abertos mantêm seu modelo, cancelamento, seleção e rolagem entre as abas. As vistas lado a lado compartilham o modelo. O aplicativo restaura abas, pinos, associações de segunda visão e linguagem; modelos e documentos do servidor são liberados quando os arquivos são fechados.

<a id="comprendre-et-modifier"></a>

## Compreender e modificar

Ctrl+clique e F12 abra uma definição. In JavaScript/TypeScript, o Ctrl+clique no caminho de uma importação abre o arquivo para a declaração do primeiro símbolo importado (ou importação padrão). Resolução relativa carrega o módulo sob demanda e usa o motor TypeScript embutida se o servidor externo estiver faltando; aliases locais, extensões omitidas e arquivos de índice são levados em conta. Importações sem símbolo abrem o início do arquivo. O clique direito permite sua visualização e busca de referência. Os resultados têm modelos carregados sob demanda para exibir seu conteúdo. Alt+Esquerda/Alt+Viagem à direita através das posições visitadas. Ctrl+ Shift+ O procura pelos símbolos do arquivo e Ctrl+T para o projeto na paleta temporária existente. Estes comandos também são acessíveis clicando com o botão direito e o Ctrl+ P paleta; Não há nenhuma barra adicional no editor.

O servidor pode fornecer conclusão, importação, documentação, assinaturas, diagnósticos, implementações e formatação. F2 e clique com o botão direito abrir o renomear; Ctrl+. mostra as correções disponíveis perto do código. Alt+Shift+ O ou clique direito organiza importações. Ações contendo alterações de texto passam por uma pré-visualização Antes/Após com a seleção de arquivos. O disco e buffers são novamente verificados antes da aplicação. Versões ultrapassadas, sobreposições e caminhos fora do projeto são rejeitados. As alterações são aplicadas em buffers com cancelamento e, em seguida, siga a configuração de backup automático.

A criação, deslocamento ou exclusão de arquivos propostos por um servidor e comandos de servidor arbitrários não são executados pelas correções. Configurações fora do projeto não são abertas por esta conexão.

<a id="recherche-et-confort"></a>

## Investigação e conforto

A pesquisa existente permanece acessível por Ctrl+Shift+F. Filtros e substituição adicionam padrões de arquivos para incluir ou excluir, separados por ponto e vírgula, por exemplo **/*. {ts, tsx}; src/**. A substituição é literal e sensível a casos, como pesquisa; carrega todas as páginas e inclui buffers modificados. Nenhuma substituição é aplicada antes da prévia. Uma operação é limitada a 100 arquivos e 8 Mio pré-visualização; uma pesquisa muito ampla requer filtros mais precisos.

Preferências → Editor reúne as seções Salvamento, Leitura e Entrada, Atalhos e Ferramentas de Língua. O menu Arquivo contém visualização lado a lado, renomeação e exclusão. A barra inferior indica o status do arquivo ativo e oferece o seletor de idioma comum ao aplicativo. Os campos de texto são validados na saída do campo ou com Enter; são reportados valores inválidos e falhas de armazenamento. Atalhos usam Ctrl, Alt, Shift e nome de tecla (F2, F12, Espaço ou letra). As configurações pertencem ao projeto.

A formatação da cópia de segurança está desabilitada por padrão. Uma vez ativado, termina antes de escrever e abandona um resultado que expirou durante a entrada. O treinador explicitamente configurado é uma prioridade, seguido pelo servidor, em seguida, ferramentas nativas para JavaScript/TypeScript, JSON, CSS/SCSS/Less e HTML. As ferramentas usam a configuração do projeto.

Os arquivos .editorconfig são lidos da pasta de arquivos para o root do projeto, com padrões legacy, root=true, unset e path. travessão_estilo, indentação_Tamanho e aba_largura ajustar o modelo; fim_da_linha, corte_a seguir_whitspace e inserir_Final_newline normaliza o texto gravado. O conteúdo permanece UTF-8, de acordo com o acesso ao arquivo existente.

<a id="serveurs-et-formateurs"></a>

## Servidores e formadores

O menu Configurar Servidores e Treinamentos mantém uma configuração JSON nas preferências locais do projeto. Nenhuma ferramenta é instalada automaticamente pela aplicação. Os comandos são executados com argumentos estruturados e um ambiente de host limpo de variáveis AppImage.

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

A raiz do servidor é a pasta mais próxima contendo um marcador, limitado ao projeto. Os marcadores padrão cobrem Cargo.toml, go.mod, pyproject.toml, pyrightconfig.json, tsconfig.json, jsconfig.json e package.json de acordo com o idioma. Subprojetos podem ter seus próprios fóruns. JavaScript e TypeScript compartilhar uma instância quando suas configurações são idênticas.

Predefinições detectam ferrugem-analisador, pyright-langserver, typescript-language-server, gopls, clangd, vscode-html-language-server, vscode-css-language-server, vscode-json-language-server, yaml-language-server, view-language-server, svelteserver, lua-language-server, zls, solargraph e intellephense. Qualquer idioma reconhecido pode usar um servidor explicitamente configurado. A disponibilidade é exibida em Preferências → Editora → Ferramentas de idioma ; Relacionando a ferramenta força sua recriação para o próximo pedido.

O motor TypeScript Só conhece modelos abertos: seus diagnósticos de sintaxe permanecem ativos, mas diagnósticos semânticos são fornecidos pelo servidor vinculado ao projeto. Isto evita falsificações « module introuvable » devido à ausência de tsconfig, ambiente e tipos de nós_módulos no motor isolado. Se nenhum servidor estiver disponível, os erros semânticos do projeto não são avaliados; Este status está indicado em Preferências → Editor → Ferramentas de idioma. As funções realmente anunciadas pelo servidor determinam as capacidades ativas. Até oito instâncias, 128 documentos por processo, 2 documentos Mio e 8 mensagens Mio. As trocas têm um atraso de oito segundos, os treinadores quinze segundos. Os processos são parados quando o projeto é alterado ou a aplicação é fechada. Novas estradas de linguagem.* são reservados para a interface, fora MCP.

<a id="couverture-et-vérification"></a>

## Cobertura e verificação

As primeiras cinquenta línguas têm um exemplo de detecção e um teste de coloração em tests/fixtures/language-samples.json. Mônaco oferece gramática integrada; gramáticas complementares garantem uma coloração lexical básica. Ver e Svelte reconhecer blocos de script JavaScript/TypeScript, CSS/SCSS/Less estilo e expressões de modelo; JSX/TSX e HTML usam sua gramática incorporada. Esta cobertura sintática não promete as mesmas capacidades semânticas em todos os ecossistemas.

Os testes incluem conflitos, cancelamento de alterações de visualização, substituição filtrada, rascunhos órfãos, preferências, arquivos mistos e virtualização de um arquivo de 100 mil linhas. Serviços reais TypeScript, Python e JSON validar navegação, referências, conclusão, assinaturas, símbolos, renome, correção de importação, diagnósticos e formatação. Outros servidores permanecem condicionados por suas capacidades de presença e versão.

Para reproduzir os testes reais do servidor em uma pasta ignorada repository :

```sh
rtk npm install --prefix src-tauri/target/lsp-validation --no-audit --no-fund --package-lock=false typescript-language-server@4.3.3 typescript@5.9.3 vscode-langservers-extracted@4.10.0 pyright@1.1.407
rtk sh scripts/build-linux-docker.sh check-languages
```

Essas dependências são usadas apenas para testes; elas não são instaladas globalmente ou incorporadas na aplicação.

<a id="matrice-des-cinquante-langages-initiaux"></a>

## Matriz das cinquenta línguas originais

A coluna servidora indica a predefinição proposta, sem garantir sua presença. « Configurable » usa o mesmo contrato LSP e requer uma configuração explícita adaptada ao servidor selecionado. A formatação nativa está disponível para JavaScript/TypeScript ; outros usam seu servidor ou o treinador configurado.

| Língua | Exemplo testado | Colorir | Servidor inicial |
|---|---|---|---|
| javascript | `sample.js` | Mónaco | typescript- language- server |
| digitação | `sample.ts` | Mónaco | typescript- language- server |
| piton | `sample.py` | Mónaco | servidor pyright- lang |
| java | `Sample.java` | Mónaco | Configurável |
| c | `sample.c` | Mónaco | clangd |
| cpp | `sample.cpp` | Mónaco | clangd |
| csharp | `Sample.cs` | Mónaco | Configurável |
| Vai. | `sample.go` | Mónaco | gopls |
| áspero | `sample.rs` | Mónaco | Analisador áspero |
| php | `sample.php` | Mónaco | intelefense |
| rubi | `sample.rb` | Mónaco | solargraph |
| rápido | `sample.swift` | Mónaco | Configurável |
| kotlin | `sample.kt` | Mónaco | Configurável |
| dardo | `sample.dart` | Mónaco | Configurável |
| scala | `sample.scala` | Mónaco | Configurável |
| r | `sample.r` | Mónaco | Configurável |
| júlia | `sample.jl` | Mónaco | Configurável |
| matlab | `sample.m` | lexical suplementar | Configurável |
| lua | `sample.lua` | Mónaco | lua-linguagem-servidor |
| perl | `sample.pl` | Mónaco | Configurável |
| shell | `sample.sh` | Mónaco | bash- language- server |
| powershell | `sample.ps1` | Mónaco | Configurável |
| sql | `sample.sql` | Mónaco | Configurável |
| objetivo-c | `sample.mm` | Mónaco | clangd |
| Groovy | `sample.groovy` | lexical suplementar | Configurável |
| vb | `sample.vb` | Mónaco | Configurável |
| fsharp | `sample.fs` | Mónaco | Configurável |
| clojur | `sample.clj` | Mónaco | Configurável |
| elixir | `sample.ex` | Mónaco | Configurável |
| erlang | `sample.erl` | lexical suplementar | Configurável |
| Haskell | `sample.hs` | lexical suplementar | Configurável |
| ocaml | `sample.ml` | lexical suplementar | Configurável |
| lisp | `sample.lisp` | lexical suplementar | Configurável |
| esquema | `sample.scm` | Mónaco | Configurável |
| raquete | `sample.rkt` | lexical suplementar | Configurável |
| clojurescript | `sample.cljs` | lexical suplementar | Configurável |
| coffescript | `sample.coffee` | Mónaco | Configurável |
| cristal | `sample.cr` | lexical suplementar | Configurável |
| nim | `sample.nim` | lexical suplementar | Configurável |
| zig | `sample.zig` | lexical suplementar | zls |
| d | `sample.d` | lexical suplementar | Configurável |
| Fortran | `sample.f90` | lexical suplementar | Configurável |
| Cobol | `sample.cob` | lexical suplementar | Configurável |
| ada | `sample.adb` | lexical suplementar | Configurável |
| Pascal | `sample.pas` | Mónaco | Configurável |
| Asm | `sample.asm` | lexical suplementar | Configurável |
| solidez | `sample.sol` | lexical suplementar | Configurável |
| vhdl | `sample.vhd` | lexical suplementar | Configurável |
| verilog | `sample.v` | Mónaco | Configurável |
| tcl | `sample.tcl` | Mónaco | Configurável |
