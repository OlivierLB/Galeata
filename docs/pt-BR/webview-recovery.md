[English](../en/webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](../es/webview-recovery.md) · [Português (Brasil)](webview-recovery.md) · [Deutsch](../de/webview-recovery.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Tela preta e tela de desligamento do motor

Galeata Monitore nativamente o fim anormal do processo WebKitGTK. Uma caixa de diálogo independente da interface permite deixar a janela aberta ou parar as atividades atuais (agentes, terminais e controles) e recarregar a interface em renderização de software.

Recarregando requer confirmação: arquivos já salvos e conversas são mantidas, mas itens não gravados podem ser perdidos. Galeata reabre o projeto atual e retoma suas sessões gravadas. Não é efectuada qualquer recarga automática.

No modo automático, a aceleração gráfica é permitida desde que nenhuma recuperação tenha sido aceita. Após a recuperação, Galeata mantém a escolha de renderização de software no arquivo `software-rendering` e reaplicá-lo para futuras janelas e lançamentos, inclusive após uma atualização. Um acidente sozinho ou recusa em recarregar não muda esta escolha. A renderização de software pode aumentar o consumo de CPU. Ele ignora o caminho da composição acelerada; não garante a resolução de todas as falhas do WebKit.

Para tentar novamente a aceleração gráfica após uma correção do WebKit ou driver, abra Recursos na barra de status, selecione renderização de hardware, então feche e reinicie GaleataO modo de software também pode ser escolhido explicitamente. A escolha é mantida no arquivo `rendering-mode` o diretório da aplicação. Voltar ao modo automático retém o marcador de recuperação anterior; uma nova recuperação aceita restaura dobramento de software automático. Para reiniciar manualmente estas opções, feche Galeata, em seguida, excluir arquivos `rendering-mode` e `software-rendering` da `${XDG_DATA_HOME:-$HOME/.local/share}/dev.olivierlb.galeata` Antes de recomeçarmos. Arquivos e sessões do projeto CLI são mantidos.

No próximo lançamento do software, Galeata definido `WEBKIT_SKIA_ENABLE_CPU_RENDERING=1` antes de criar processos Tauri e WebKit. Isso também desativa a pintura GPU de Skia, distinta da composição gráfica desativada ao recarregar. Uma reinicialização de Galeata É necessário aplicar esta protecção à Skia após a primeira recuperação. Evento `webview.software_rendering` Confirmar este começo. Se a salvamento falhar, `webview.rendering_save_failed` é atualizado: a renderização de software permanece ativa para a visualização recuperada, mas sua retenção no próximo lançamento não é garantida.

Registro de diagnóstico local `webview.crashed`, `webview.memory_limit` ou `webview.terminated`então `webview.recovery_started` se o carregamento foi solicitado ao WebKit. Este último evento não prova que a página terminou de carregar. Uma falha ou superação de memória do processo web também produz imediatamente um relatório `webview_crash`, antes da recuperação. Esses eventos técnicos permanecem inconversiais.

Foremissão #44, o jornal kernel de 27 de novembro de 2026 indica às 17:00:39 um erro `invalid opcode` Tópico `eadedCompositor`, em `libwebkit2gtk-4.1.so.0`. O servidor ainda respondeu às ferramentas MCP após o visor desaparecer. O usuário então matou o processo principal, que produziu o relatório `abnormal_exit`. A causa interna do erro do WebKit permanece indeterminada; Recuperação evita matar Galeata para sair deste estado.

Os quatro incidentes de 30 de Novembro e 1 de Dezembro de 2026 atingiram a compensação `0x733648` WebKitGTK `2.50.4-0ubuntu0.22.04.1`, Build-ID `5453dc26598bc698bee8376a0266f979a653dac7`. Símbolos Oficiais do Ubuntu Identificam Paragem Voluntária `ud2` em um controle de terminal em `GrResourceCache::notifyARefCntReachedZero`via `removeFromNonpurgeableArray` e `SkTDArray` O cache de recursos da GPU de Skia é inconsistente quando um recurso é liberado. O estado que corrompeu este cache não foi reproduzido; Estes traços por si só não permitem que a falha seja atribuída ao driver NVIDIA ou a uma determinada ação do usuário. A configuração da CPU ignora este caminho da GPU. O seu efeito é descrito no [Código WebKitGTK 2.50.4](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebKit/WebProcess/glib/WebProcessGLib.cpp) e in [Motor de pintura Skia desta versão](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebCore/platform/graphics/skia/SkiaPaintingEngine.cpp).

Um teste nativo ignorado por padrão realmente termina um processo WebKit através de sua API, recarregar a página em renderização de software e esperar pelo fim da carga. Deve ser executado em uma tela virtual isolada, com GTK e WebKitGTK disponíveis:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

Este teste valida o sinal e recarregamento de uma página real no WebKit; ele não reproduz o erro do driver ou compositor no post do usuário e não clica na caixa de diálogo nativa.
