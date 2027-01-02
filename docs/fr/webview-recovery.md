[English](../en/webview-recovery.md) · [Français](webview-recovery.md) · [Español](../es/webview-recovery.md) · [Português (Brasil)](../pt-BR/webview-recovery.md) · [Deutsch](../de/webview-recovery.md)

# Écran noir et arrêt du moteur d’affichage

Galeata surveille nativement la fin anormale du processus WebKitGTK. Une boîte de dialogue indépendante de l’interface permet alors de laisser la fenêtre ouverte ou d’arrêter les activités en cours (agents, terminaux et contrôles) et de recharger l’interface en rendu logiciel.

Le rechargement demande une confirmation : les fichiers et conversations déjà enregistrés sont conservés, mais les éléments non enregistrés peuvent être perdus. Galeata rouvre le projet courant et reprend ses sessions enregistrées. Aucun rechargement automatique n’est effectué.

Si l’affichage reste arrêté, la fermeture utilise une confirmation native. Annuler laisse les activités intactes ; confirmer arrête les activités et ferme l’application. Les modifications non enregistrées peuvent être perdues.

En mode automatique, l’accélération graphique est autorisée tant qu’aucune récupération n’a été acceptée. Après une récupération, Galeata conserve le choix du rendu logiciel dans le fichier `software-rendering` de son répertoire de données et le réapplique aux prochaines fenêtres et aux prochains lancements, y compris après une mise à jour. Un plantage seul ou le refus de recharger ne modifie pas ce choix. Le rendu logiciel peut augmenter la consommation CPU. Il contourne le chemin de composition accélérée ; il ne garantit pas la résolution de toutes les défaillances WebKit.

Pour réessayer l’accélération graphique après une correction de WebKit ou du pilote, ouvrir Ressources dans la barre d’état, choisir le rendu matériel, puis fermer et relancer Galeata. Le mode logiciel peut aussi être choisi explicitement. Le choix est conservé dans le fichier `rendering-mode` du répertoire applicatif. Revenir au mode automatique conserve le marqueur de récupération antérieur ; une nouvelle récupération acceptée rétablit le repli logiciel automatique. Pour réinitialiser manuellement ces choix, fermer Galeata, puis supprimer les fichiers `rendering-mode` et `software-rendering` de `${XDG_DATA_HOME:-$HOME/.local/share}/dev.olivierlb.galeata` avant de relancer. Les fichiers des projets et les sessions des CLI sont conservés.

Au prochain lancement en mode logiciel, Galeata définit `WEBKIT_SKIA_ENABLE_CPU_RENDERING=1` avant de créer Tauri et les processus WebKit. Cela désactive aussi la peinture GPU de Skia, distincte de la composition graphique désactivée lors du rechargement. Un redémarrage de Galeata est nécessaire pour appliquer cette protection à Skia après la première récupération. L’événement `webview.software_rendering` confirme ce démarrage. Si l’enregistrement échoue, `webview.rendering_save_failed` est journalisé : le rendu logiciel reste actif pour la vue récupérée, mais sa conservation au prochain lancement n’est pas garantie.

Les diagnostics locaux enregistrent `webview.crashed`, `webview.memory_limit` ou `webview.terminated`, puis `webview.recovery_started` si le rechargement a été demandé à WebKit. Ce dernier événement ne prouve pas que la page a fini de se charger. Un plantage ou un dépassement de mémoire du processus web produit aussi immédiatement un rapport `webview_crash`, avant la récupération. Ces événements techniques restent sans contenu de conversation.

Pour l’issue #44, le journal noyau du 27 novembre 2026 indique à 17 h 00 min 39 une erreur `invalid opcode` du thread `eadedCompositor`, dans `libwebkit2gtk-4.1.so.0`. Le serveur répondait encore aux outils MCP après la disparition de l’affichage. L’utilisateur a ensuite tué le processus principal, ce qui a produit le rapport `abnormal_exit`. La cause interne de l’erreur WebKit reste indéterminée ; la récupération évite de devoir tuer Galeata pour sortir de cet état.

Les quatre incidents des 30 novembre et 1er décembre 2026 atteignent l’offset `0x733648` de WebKitGTK `2.50.4-0ubuntu0.22.04.1`, Build-ID `5453dc26598bc698bee8376a0266f979a653dac7`. Les symboles officiels Ubuntu identifient un arrêt volontaire `ud2` sur un contrôle de bornes dans `GrResourceCache::notifyARefCntReachedZero`, via `removeFromNonpurgeableArray` et `SkTDArray` : le cache des ressources GPU de Skia est incohérent lors de la libération d’une ressource. L’état ayant corrompu ce cache n’a pas été reproduit ; ces traces seules ne permettent pas d’attribuer le défaut au pilote NVIDIA ou à une action particulière de l’utilisateur. Le réglage CPU contourne ce chemin GPU. Son effet est décrit dans le [code de WebKitGTK 2.50.4](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebKit/WebProcess/glib/WebProcessGLib.cpp) et dans le [moteur de peinture Skia de cette version](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebCore/platform/graphics/skia/SkiaPaintingEngine.cpp).

Un test natif ignoré par défaut termine réellement un processus WebKit via son API, recharge la page en rendu logiciel et attend la fin du chargement. Il doit être exécuté sur un écran virtuel isolé, avec GTK et WebKitGTK disponibles :

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

Ce test valide le signal et le rechargement d’une page réelle dans WebKit ; il ne reproduit pas l’erreur du pilote ou du compositeur sur le poste de l’utilisateur et ne clique pas dans la boîte de dialogue native.
