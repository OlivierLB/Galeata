[English](../en/webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](../es/webview-recovery.md) · [Português (Brasil)](webview-recovery.md) · [Deutsch](../de/webview-recovery.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Tela preta e falha do mecanismo de exibição

Galeata monitora nativamente o encerramento anormal do processo WebKitGTK. Um diálogo independente da interface permite deixar a janela aberta ou interromper atividades em andamento (agentes, terminais e verificações) e recarregar a interface usando renderização por software.

Recarregar exige confirmação: arquivos e conversas salvos são preservados, mas itens não salvos podem ser perdidos. Galeata reabre o projeto atual e retoma suas sessões salvas. Nenhum recarregamento automático é realizado.

Se o motor de renderização continuar indisponível, fechar a janela exige uma confirmação nativa. Cancelar mantém as atividades em andamento; confirmar interrompe as atividades e fecha o aplicativo. Alterações não salvas podem ser perdidas.

No modo automático, a aceleração gráfica é permitida até que uma recuperação seja aceita. Após a recuperação, Galeata mantém a opção de renderização por software no arquivo `software-rendering` em seu diretório de dados e a reaplica a janelas e inicializações subsequentes, inclusive após atualizações. Uma falha isolada ou recusa de recarregamento não altera essa configuração. A renderização por software pode aumentar o uso de CPU. Contorna a composição acelerada; não garante correção de todas as falhas do WebKit.

Para tentar novamente a aceleração gráfica após uma correção do WebKit ou do driver, abra Recursos na barra de status, escolha renderização por hardware e feche e reinicie Galeata. O modo software também pode ser selecionado explicitamente. A configuração é salva no arquivo `rendering-mode` no diretório de dados do aplicativo. Voltar ao modo automático preserva o marcador de recuperação anterior; aceitar uma nova recuperação restaura o fallback automático para renderização por software. Para redefinir essas configurações manualmente, feche Galeata, exclua os arquivos `rendering-mode` e `software-rendering` ligado `${XDG_DATA_HOME:-$HOME/.local/share}/dev.olivierlb.galeata` antes de reiniciar. Arquivos de projeto e sessões do CLI são preservados.

Na próxima inicialização no modo software, Galeata define `WEBKIT_SKIA_ENABLE_CPU_RENDERING=1` antes de criar processos Tauri e WebKit. Isso também desativa a renderização GPU do Skia, que é distinta da composição acelerada desativada ao recarregar. Reiniciar Galeata é necessário para aplicar essa proteção ao Skia após a primeira recuperação. O evento `webview.software_rendering` confirma essa inicialização. Se o salvamento falhar, `webview.rendering_save_failed` é registrado: a renderização por software continua ativa para a visualização recuperada, mas sua persistência na próxima inicialização não é garantida.

Os diagnósticos locais registram `webview.crashed`, `webview.memory_limit` ou `webview.terminated`, depois `webview.recovery_started` se foi solicitado ao WebKit que recarregasse. Esse evento não comprova que a página terminou de carregar. Uma falha ou estouro do limite de memória no processo web também produz imediatamente um relatório `webview_crash`, antes da recuperação. Esses eventos técnicos não contêm conteúdo de conversas.

Para o issue nº 44, o log do kernel de 27 de novembro de 2026 às 17:00:39 registra um `invalid opcode` erro na thread `eadedCompositor`, em `libwebkit2gtk-4.1.so.0`. O servidor continuava respondendo a ferramentas MCP após o desaparecimento da exibição. O usuário então encerrou à força o processo principal, produzindo o relatório `abnormal_exit`. A causa raiz do erro do WebKit continua indeterminada; a recuperação evita ter de encerrar à força Galeata para sair desse estado.

Os quatro incidentes de 30 de novembro e 1º de dezembro de 2026 chegam ao offset `0x733648` no WebKitGTK `2.50.4-0ubuntu0.22.04.1`, Build-ID `5453dc26598bc698bee8376a0266f979a653dac7`. Símbolos oficiais do Ubuntu identificam um `ud2` trap intencional em uma verificação de limites em `GrResourceCache::notifyARefCntReachedZero`via `removeFromNonpurgeableArray` e `SkTDArray` : o cache de recursos GPU do Skia está inconsistente quando um recurso é liberado. O estado que corrompeu esse cache não foi reproduzido; esses traces, por si sós, não permitem atribuir a falha ao driver NVIDIA ou a uma ação específica do usuário. A configuração de CPU contorna esse caminho GPU. Seu efeito é descrito no [Código-fonte do WebKitGTK 2.50.4](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebKit/WebProcess/glib/WebProcessGLib.cpp) e in [Mecanismo de renderização Skia nesta versão](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebCore/platform/graphics/skia/SkiaPaintingEngine.cpp).

Um teste nativo ignorado por padrão realmente encerra um processo WebKit por meio de seu API, recarrega a página usando renderização por software e aguarda o término do carregamento. Execute-o em uma tela virtual isolada com GTK e WebKitGTK disponíveis:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

Esse teste valida o sinal e o recarregamento de uma página real no WebKit. Não reproduz o erro de driver ou compositor na máquina do usuário nem clica no diálogo nativo.
