[English](webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](../es/webview-recovery.md) · [Português (Brasil)](../pt-BR/webview-recovery.md) · [Deutsch](../de/webview-recovery.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Black screen and engine shutdown display

Galeata Natively monitor the abnormal end of the WebKitGTK process. An interface-independent dialog box allows you to leave the window open or stop the current activities (agents, terminals and controls) and reload the interface in software rendering.

Reloading requires confirmation: already saved files and conversations are kept, but unrecorded items can be lost. Galeata reopens the current project and resumes its recorded sessions. No automatic reloading is carried out.

In automatic mode, graphic acceleration is allowed as long as no recovery has been accepted. After recovery, Galeata retains the choice of software rendering in the file `software-rendering` and reapply it to future windows and launches, including after an update. A crash alone or refusal to reload does not change this choice. Software rendering can increase CPU consumption. It bypasses the path of accelerated composition; it does not guarantee the resolution of all WebKit failures.

To retry the graphical acceleration after a WebKit or driver correction, open Resources in the status bar, select hardware rendering, then close and restart Galeata. Software mode can also be explicitly chosen. The choice is kept in the file `rendering-mode` the application directory. Return to automatic mode retains the previous recovery marker; a new accepted recovery restores automatic software folding. To manually reset these choices, close Galeata, then delete files `rendering-mode` and `software-rendering` of the `${XDG_DATA_HOME:-$HOME/.local/share}/dev.olivierlb.galeata` Before we start again. Project files and sessions CLI are retained.

At the next software launch, Galeata defined `WEBKIT_SKIA_ENABLE_CPU_RENDERING=1` before creating Tauri and WebKit processes. This also disables Skia's GPU paint, distinct from the graphic composition disabled when reloading. A restart of Galeata is necessary to apply this protection to Skia after the first recovery. Event `webview.software_rendering` confirm this start. If the recording fails, `webview.rendering_save_failed` is updated: the software rendering remains active for the recovered view, but its retention at the next launch is not guaranteed.

Local diagnostics record `webview.crashed`, `webview.memory_limit` or `webview.terminated`then `webview.recovery_started` if reloading has been requested from WebKit. This last event does not prove that the page has finished loading. A crash or memory overrun of the web process also immediately produces a report `webview_crash`, before recovery. These technical events remain unconversial.

Forissue #44, the kernel newspaper of November 27, 2026 indicates at 17:00:39 an error `invalid opcode` Thread `eadedCompositor`, in `libwebkit2gtk-4.1.so.0`. The server still responded to the tools MCP after the display disappears. The user then killed the main process, which produced the report `abnormal_exit`. The internal cause of WebKit error remains undetermined; Recovery avoids killing Galeata to get out of this state.

The four incidents of 30 November and 1 December 2026 reached the offset `0x733648` WebKitGTK `2.50.4-0ubuntu0.22.04.1`, Build-ID `5453dc26598bc698bee8376a0266f979a653dac7`. Ubuntu Official Symbols Identify Voluntary Stoppage `ud2` on a terminal control in `GrResourceCache::notifyARefCntReachedZero`via `removeFromNonpurgeableArray` and `SkTDArray` Skia's GPU resource cache is inconsistent when a resource is released. The state having corrupted this cache was not reproduced; These traces alone do not allow the fault to be attributed to the NVIDIA driver or to a particular user action. The CPU setting bypasses this GPU path. Its effect is described in the [WebKitGTK code 2.50.4](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebKit/WebProcess/glib/WebProcessGLib.cpp) and in [Skia paint engine of this version](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebCore/platform/graphics/skia/SkiaPaintingEngine.cpp).

A native test ignored by default actually ends a WebKit process via its API, reload the page in software rendering and wait for the end of the load. It must be executed on an isolated virtual screen, with GTK and WebKitGTK available:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

This test validates the signal and reloading of a real page in WebKit; it does not reproduce the error of the driver or composer on the user's post and does not click in the native dialog box.
