[English](../en/security.md) · [Français](security.md) · [Español](../es/security.md) · [Português (Brasil)](../pt-BR/security.md) · [Deutsch](../de/security.md)

# Sécurité

## Versions prises en charge

Galeata est en développement actif. Les corrections de sécurité sont appliquées
à la branche `main` et à la dernière version publiée. Les anciennes versions
ne reçoivent pas de correctifs séparés.

## Signaler une vulnérabilité

Utilisez le [signalement privé GitHub](https://github.com/OlivierLB/Galeata/security/advisories/new).
Ne publiez pas de faille ou de secret dans une issue ou une pull request publique.

Indiquez la version ou le commit, les étapes de reproduction, l'impact possible
et, si nécessaire, un exemple minimal sans identifiants ni données personnelles.
Le mainteneur pourra échanger avec vous dans ce signalement privé et coordonner
la publication de la correction. Aucun délai de réponse n'est garanti.

Si un identifiant a été exposé, révoquez-le immédiatement auprès du fournisseur :
supprimer le fichier ou le commit ne suffit pas à invalider un secret.

## Limites du MCP interne

Le MCP interne est un service local stdio et socket Unix, lié à un projet ouvert. Il n’expose pas d’API HTTP publique ni de connexion OAuth. L’accès repose sur les permissions Linux : répertoire applicatif `0700`, socket `0600`. Un processus exécuté sous le même compte reste dans ce périmètre de confiance ; un autre utilisateur ayant les privilèges administrateur peut également contourner ces permissions.

Les outils publiés et leurs effets sont décrits dans le [contrat MCP](mcp.md). Les fichiers et diffs restent confinés au projet, avec refus des chemins parents, chemins absolus, métadonnées `.git` et liens symboliques qui sortent du projet. Les outils de recherche et Git peuvent lancer `rg` et `git` avec des arguments structurés, une durée et une sortie bornées. Les outils de lecture ne permettent pas de fournir une commande arbitraire. Les outils de mission lancent toutefois un exécutant dans une copie privée et permettent au pilote de déclencher l’intégration automatique dans l’original, avec protection des buffers et contrôle des versions. Cette copie ne constitue pas un confinement système des commandes ou du réseau. Voir le [guide des missions](missions.md) pour les limites et la reprise. Les outils `code.*` peuvent aussi lancer les serveurs de langage configurés par l’utilisateur lorsque celui-ci l’a autorisé pour ce projet ; ces processus ne sont pas confinés par le MCP et conservent leurs propres accès. Le MCP ne donne pas accès au coffre de jetons.

Les outils de plan peuvent remplacer l’objectif, les étapes ou leur état ; les révisions empêchent l’écrasement silencieux d’une modification concurrente. Les autres écritures ajoutent des déclarations ou présentent un fichier dans l’interface. Ces fonctions ne prouvent pas la véracité des déclarations d’un agent : une vérification rapportée reste `agent_reported`.

Cette restriction porte sur le serveur MCP de Galeata. Les CLI Codex et Claude Code, le terminal, les contrôles et les serveurs de langage lancés par l’utilisateur sont des processus distincts, soumis à leurs propres permissions et réglages. Le contenu des fichiers, instructions de projet et résultats d’outils reste une entrée potentiellement non fiable pour un agent.

Le [relais de plantages](crash-relay.md) est un service séparé, sous `services/crash-relay/`. Ses variables de déploiement (`GITHUB_TOKEN`, `GITHUB_TOKEN_FILE`, `GITHUB_REPOSITORY`, `LISTEN_HOST`, `PORT`) ne sont pas des paramètres à fournir au client MCP. Son jeton sert à contacter GitHub pour les rapports ; il n’est pas distribué avec l’application ni lu par les outils MCP. Une analyse de tout le dépôt peut réunir ces deux composants dans un même inventaire : leurs accès doivent être évalués séparément.

Pour retrouver les handlers : [`mcp.rs`](../../src-tauri/src/mcp.rs) publie les schémas, valide les appels et sert le socket ; [`State::dispatch` dans `lib.rs`](../../src-tauri/src/lib.rs) reçoit les appels avec `agent=true`, applique les gardes d’autorisation et appelle [`store.rs`](../../src-tauri/src/store.rs), [`workspace.rs`](../../src-tauri/src/workspace.rs) ou [`git.rs`](../../src-tauri/src/git.rs). Les nouvelles vues, réservations et opérations ciblées sont dans [`agent_tools.rs`](../../src-tauri/src/agent_tools.rs). [`galeata-mcp.rs`](../../src-tauri/src/bin/galeata-mcp.rs) assure uniquement le transport stdio vers ce socket. Le [test natif](../../src-tauri/src/mcp_native_tests.rs) utilise ce chemin de production sans remplacer les handlers.

## Reproduire les vérifications MCP

Les tests unitaires contrôlent les quatre annotations, les arguments requis et le routage des 27 noms publiés. Le test natif `native_mcp_socket_exercises_all_tools_and_access_boundaries` traverse le vrai socket Unix, le protocole JSON-RPC et `State::dispatch` avec un projet Git et une base SQLite temporaires. Il contrôle les effets des 27 outils, la persistance des plans et événements, les conflits de révision, les permissions du socket, les chemins interdits et les opérations réservées à l’interface. Il ne lance pas de fournisseur IA et n’utilise pas de compte distant. Un serveur LSP de fixture vérifie le transport réel des quatre requêtes sémantiques sans installation de serveur tiers.

```sh
sh scripts/build-linux-docker.sh check
```

Ce script exécute aussi le test natif sous un écran virtuel et une session D-Bus isolés. La [CI](../../.github/workflows/ci.yml) fait de même. Une réussite de ces tests n’équivaut pas à un audit externe ni à une observation indépendante de M8ven. La politique de confidentialité décrit les [données et destinataires](privacy.md), notamment les rapports automatiques de plantage.

## Contexte éditeur et réservations

Le partage des buffers et l’accès sémantique sont deux autorisations locales distinctes, désactivées par défaut et activables uniquement par l’interface pour le projet courant. La sélection et les modifications non enregistrées ne sont accessibles que si le partage éditeur est actif ; les instantanés expirent après 30 secondes. Les réservations de fichiers sont coopératives, temporaires et limitées au projet : elles ne constituent pas un verrou sur le système de fichiers. La libération et le renouvellement demandent le jeton de réservation, la session propriétaire et la conversation d’origine. Les lectures d’activité et de passation filtrent la conversation avant de limiter les résultats.
