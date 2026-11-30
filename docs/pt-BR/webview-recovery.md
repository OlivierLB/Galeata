[English](../en/webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](../es/webview-recovery.md) · [Português (Brasil)](webview-recovery.md) · [Deutsch](../de/webview-recovery.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Tela preta e tela de desligamento do motor

Galeata Monitore nativamente o fim anormal do processo WebKitGTK. Uma caixa de diálogo independente da interface permite deixar a janela aberta ou parar as atividades atuais (agentes, terminais e controles) e recarregar a interface em renderização de software.

Recarregando requer confirmação: arquivos já salvos e conversas são mantidas, mas itens não gravados podem ser perdidos. Galeata reabre o projeto atual e retoma suas sessões gravadas. Não é efectuada qualquer recarga automática.

A aceleração gráfica permanece ativa em operação normal. Após a recuperação, é desativado apenas para a vista em causa e até que o pedido seja encerrado. A renderização de software pode aumentar o consumo de CPU. Ele ignora o caminho da composição acelerada; não garante a resolução de todas as falhas do WebKit.

Registro de diagnóstico local `webview.crashed`, `webview.memory_limit` ou `webview.terminated`então `webview.recovery_started` se o carregamento foi solicitado ao WebKit. Este último evento não prova que a página terminou de carregar. Uma falha ou superação de memória do processo web também produz imediatamente um relatório `webview_crash`, antes da recuperação. Esses eventos técnicos permanecem inconversiais.

Foremissão #44, o jornal kernel de 27 de novembro de 2026 indica às 17:00:39 um erro `invalid opcode` Tópico `eadedCompositor`, em `libwebkit2gtk-4.1.so.0`. O servidor ainda respondeu às ferramentas MCP após o visor desaparecer. O usuário então matou o processo principal, que produziu o relatório `abnormal_exit`. A causa interna do erro do WebKit permanece indeterminada; Recuperação evita matar Galeata para sair deste estado.

Um teste nativo ignorado por padrão realmente termina um processo WebKit através de sua API, recarregar a página em renderização de software e esperar pelo fim da carga. Deve ser executado em uma tela virtual isolada, com GTK e WebKitGTK disponíveis:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

Este teste valida o sinal e recarregamento de uma página real no WebKit; ele não reproduz o erro do driver ou compositor no post do usuário e não clica na caixa de diálogo nativa.
