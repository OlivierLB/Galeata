[English](webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](../es/webview-recovery.md) · [Português (Brasil)](../pt-BR/webview-recovery.md) · [Deutsch](../de/webview-recovery.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Black screen and display engine failure

Galeata natively monitors abnormal termination of the WebKitGTK process. A dialog independent of the interface lets you leave the window open or stop ongoing activities (agents, terminals and checks) and reload the interface using software rendering.

Reloading requires confirmation: saved files and conversations are preserved, but unsaved items may be lost. Galeata reopens the current project and resumes its saved sessions. No automatic reload is performed.

If the renderer remains unavailable, closing the window requires native confirmation. Cancelling leaves activities running; confirming stops activities and closes the application. Unsaved changes may be lost.

In automatic mode, graphics acceleration is allowed until a recovery has been accepted. After recovery, Galeata retains the choice of software rendering in the file `software-rendering` in its data directory and reapplies it to subsequent windows and launches, including after updates. A crash alone or refusal to reload does not change this setting. Software rendering may increase CPU usage. It bypasses accelerated compositing; it does not guarantee a fix for all WebKit failures.

To retry graphics acceleration after a WebKit or driver fix, open Resources in the status bar, choose hardware rendering, then close and restart Galeata. Software mode can also be selected explicitly. The setting is saved in the file `rendering-mode` in the application data directory. Returning to automatic mode preserves the previous recovery marker; accepting a new recovery restores automatic fallback to software rendering. To reset these settings manually, close Galeata, then delete files `rendering-mode` and `software-rendering` on `${XDG_DATA_HOME:-$HOME/.local/share}/dev.olivierlb.galeata` before restarting. Project files and sessions of the CLI are retained.

On the next launch in software mode, Galeata sets `WEBKIT_SKIA_ENABLE_CPU_RENDERING=1` before creating Tauri and WebKit processes. This also disables Skia GPU painting, which is distinct from the accelerated compositing disabled on reload. Restarting Galeata is necessary to apply this protection to Skia after the first recovery. The `webview.software_rendering` event confirms this startup. If saving fails, `webview.rendering_save_failed` is logged: software rendering stays active for the recovered view, but persistence at the next launch is not guaranteed.

Local diagnostics record `webview.crashed`, `webview.memory_limit` or `webview.terminated`, then `webview.recovery_started` if WebKit was asked to reload. This event does not prove the page finished loading. A crash or memory-limit breach in the web process also immediately produces a `webview_crash`report, before recovery. These technical events contain no conversation content.

For the issue #44, the kernel log on November 27, 2026 at 17:00:39 records an `invalid opcode` error in the thread `eadedCompositor`, in `libwebkit2gtk-4.1.so.0`. The server was still responding to MCP tools after the display disappeared. The user then killed the main process, producing the `abnormal_exit`report. The underlying cause of the WebKit error remains undetermined; recovery avoids having to kill Galeata to get out of this state.

The four incidents on November 30 and December 1, 2026 reach offset `0x733648` in WebKitGTK `2.50.4-0ubuntu0.22.04.1`, Build-ID `5453dc26598bc698bee8376a0266f979a653dac7`. Official Ubuntu symbols identify an intentional `ud2` trap at a bounds check in `GrResourceCache::notifyARefCntReachedZero`via `removeFromNonpurgeableArray` and `SkTDArray` : Skia's GPU resource cache is inconsistent when a resource is released. The state that corrupted this cache has not been reproduced; these traces alone cannot attribute the fault to the NVIDIA driver or a particular user action. The CPU setting bypasses this GPU path. Its effect is described in the [WebKitGTK 2.50.4 source](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebKit/WebProcess/glib/WebProcessGLib.cpp) and in [Skia painting engine in this version](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebCore/platform/graphics/skia/SkiaPaintingEngine.cpp).

A native test skipped by default actually terminates a WebKit process through its API, reloads the page using software rendering and waits for it to finish loading. Run it on an isolated virtual display with GTK and WebKitGTK available:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

This test validates the signal and reload of a real page in WebKit. It does not reproduce the driver or compositor error on the user's machine or click the native dialog.
