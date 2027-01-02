/* Minimal system WebKitGTK accessibility reproducer; no Galeata or user data. */
#include <gtk/gtk.h>
#include <webkit2/webkit2.h>
#include <stdio.h>
#include <string.h>

static void terminated(WebKitWebView *view,
                       WebKitWebProcessTerminationReason reason,
                       gpointer data) {
    (void)view;
    (void)data;
    fprintf(stderr, "web-process-terminated reason=%d\n", (int)reason);
    fflush(stderr);
}

int main(int argc, char **argv) {
    if (argc != 2) return 2;
    const char *mode = argv[1];
    if (strcmp(mode, "plain-manual") && strcmp(mode, "plain-autofocus") &&
        strcmp(mode, "flat-autofocus") && strcmp(mode, "tablist-manual") &&
        strcmp(mode, "tablist-autofocus") && strcmp(mode, "tablist-deferred") &&
        strcmp(mode, "tablist-no-remove-autofocus")) return 2;

    g_set_prgname("galeata-focus-probe");
    gtk_init(NULL, NULL);
    GtkWidget *window = gtk_window_new(GTK_WINDOW_TOPLEVEL);
    gtk_window_set_title(GTK_WINDOW(window), "WebKit focus probe");
    gtk_window_set_default_size(GTK_WINDOW(window), 640, 320);
    g_signal_connect(window, "destroy", G_CALLBACK(gtk_main_quit), NULL);
    WebKitWebView *view = WEBKIT_WEB_VIEW(webkit_web_view_new());
    g_signal_connect(view, "web-process-terminated", G_CALLBACK(terminated), NULL);
    webkit_settings_set_enable_write_console_messages_to_stdout(
        webkit_web_view_get_settings(view), TRUE);
    gtk_container_add(GTK_CONTAINER(window), GTK_WIDGET(view));
    gchar *html = g_strdup_printf(
        "<!doctype html><meta charset=utf-8><title>Focus probe</title>"
        "<body><main id='root'></main><script>"
        "const mode='%s';const root=document.querySelector('#root');"
        "const input=()=>{const n=document.createElement('input');"
        "n.setAttribute('aria-label','Conversation name');n.value='Synthetic';"
        "n.onfocus=()=>console.log('dom-focus');"
        "n.onblur=()=>console.log('dom-blur');return n;};"
        "if(mode.startsWith('plain')){const n=input();root.append(n);"
        "if(mode.endsWith('autofocus'))n.focus();}"
        "else{const list=document.createElement('div');"
        "if(mode.startsWith('tablist'))list.setAttribute('role','tablist');"
        "const group=document.createElement('div');group.draggable=true;"
        "const tab=document.createElement('button');tab.textContent='Synthetic';"
        "if(mode.startsWith('tablist'))tab.setAttribute('role','tab');"
        "group.append(tab);const rename=document.createElement('button');"
        "rename.textContent='Rename';group.append(rename);list.append(group);root.append(list);"
        "rename.onclick=()=>{const n=input();group.draggable=false;"
        "rename.replaceWith(n);n.onblur=()=>{console.log('dom-blur');"
        "if(mode==='tablist-deferred')setTimeout(()=>{if(document.activeElement!==n)n.replaceWith(rename);},0);"
        "else if(mode!=='tablist-no-remove-autofocus')n.replaceWith(rename);};"
        "if(mode.endsWith('autofocus')||mode==='tablist-deferred')n.focus();};}"
        "console.log('dom-ready '+mode);</script>", mode);
    webkit_web_view_load_html(view, html, NULL);
    g_free(html);
    gtk_widget_show_all(window);
    gtk_window_present(GTK_WINDOW(window));
    gtk_main();
    return 0;
}
