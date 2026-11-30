[English](../en/validation.md) · [Français](validation.md) · [Español](../es/validation.md) · [Português (Brasil)](../pt-BR/validation.md) · [Deutsch](../de/validation.md)

# État de validation — Galeata 0.1.0

La [CI Linux de la version consolidée](https://github.com/OlivierLB/Galeata/actions/runs/45378956521) a réussi. Les résultats ci-dessous distinguent les contrôles automatiques des essais interactifs restant à effectuer.

## Vérifications réussies

Pour le natif sur Ubuntu 22.04 et l’interface sur Ubuntu 24.04, avec Node 24 et Rust stable :

- Vérification TypeScript et compilation Vite avec les dépendances officielles et Monaco.
- **7 tests JavaScript** : domaine, limites de l’aperçu, navigation vers un buffer, conflits de révision et isolation des mutations du plan.
- **3 parcours Playwright Chromium** : exploration/recherche, fournisseurs indisponibles en aperçu, modification et persistance du plan, palette clavier et panneau repliable.
- **10 tests Rust** : persistance et atomicité plan/événement, conflit de révision, validation du plan, confinement des chemins et liens symboliques, conflit avec une modification externe.
- Ces tests couvrent aussi le transport MCP, les arguments inconnus, le dépôt Git temporaire avec chemin Unicode et espace, le staging, les diffs, la désindexation et la suppression d’un dossier.
- Un test vérifie qu’un sous-processus conservant une sortie ouverte ne bloque pas indéfiniment une commande.
- **5 tests Python de l’installateur** : lanceur, entrée de menu valide, arguments Unicode et chemins avec espaces, réinstallation conservant les données et refus des paquets incorrects.
- Clippy, compilation Linux optimisée et génération du paquet Debian.
- Extraction du paquet : présence et permissions exécutables de Galeata et de sa passerelle MCP ; exécution réelle de la passerelle et réponse JSON-RPC indiquant l’absence de l’IDE.

Les lockfiles npm et Cargo proviennent de cette exécution. Le code Rust a été formaté avec rustfmt avant les tests, puis réintégré dans le dépôt. La CI utilise désormais les dépendances verrouillées et contrôle le format Rust.

## Vérifications locales complémentaires

- 2026-11-30, extensions MCP : 27 outils publiés, avec 102 tests Rust réussis au total (101 dans le workspace et un parcours natif supplémentaire sous Xvfb/D-Bus), formatage et Clippy avec avertissements refusés. Le parcours natif exerce les 27 outils via le vrai socket, dont les quatre requêtes sémantiques avec un serveur LSP de fixture. Les tests couvrent aussi les lots de plan sans écriture partielle, les passations après plus de 100 événements, l’isolation des conversations et deux réservations concurrentes avec un seul propriétaire. Les trois autres tests ignorés restent hors de ce contrôle. Les 90 tests Node, 29 tests de composants et 76 parcours Playwright passent, ainsi que TypeScript et Vite. Le parcours de partage vérifie le refus par défaut, la publication d’un buffer non enregistré et la révocation. La première suite navigateur avec six workers a eu deux délais de chargement et une collision de traces due à un lancement parallèle ; le passage complet isolé avec deux workers réussit sans échec. Ces résultats restent rapportés par l’agent.

- 2026-11-30 : formatage, Clippy avec avertissements refusés et 96 tests Rust du workspace réussis dans Docker. Le test natif supplémentaire `native_mcp_socket_exercises_all_tools_and_access_boundaries` réussit sous Xvfb et D-Bus isolés : appels JSON-RPC au vrai socket Unix, effets des 14 outils sur un projet Git et une base SQLite temporaires, persistance, conflit de révision sans événement ajouté, permissions du socket et refus d’opérations ou de chemins interdits. Les trois autres tests ignorés (serveurs de langage réels, récupération WebKit native et mesure de débit) ne sont pas exécutés par ce contrôle. Les neuf tests des liens documentaires et du générateur wiki réussissent. Ces résultats sont rapportés par l’agent ; ils ne constituent pas une vérification indépendante de M8ven.

- Rendu Firefox headless à 1 500 × 950, inspecté visuellement.
- Éditeur simplifié explicitement affiché lorsque Monaco n’est pas disponible.
- Tests Node et compilation de l’interface avec les outils disponibles localement.
- Historique et arbres Git locaux synchronisés avec les commits publiés, en contrôlant leurs SHA.
- 2026-11-24 : les 14 tests Python d’installation passent. L’AppImage et le `.deb` réels ont été construits dans Docker (Ubuntu 22.04) et vérifiés par `check-package.mjs`, puis l’AppImage a été installée localement avec `install.sh`. `smoke-release.sh` passe sur Ubuntu 22.04 et 24.04 : installation sans droits administrateur, passerelle MCP embarquée, résolution des bibliothèques et application maintenue ouverte 15 secondes sous écran virtuel. Les conteneurs fournissent les bibliothèques graphiques de base d’un bureau Linux ; GTK, WebKit et FUSE ne sont pas préinstallés.
- 2026-11-24 : bibliothèque `galeata-agent-protocol` : 31 tests Rust passent (rejeu des sessions Claude Code 2.1.331 et Codex 0.172.0 capturées, transport de bout en bout avec un faux CLI, arrêt du groupe de processus et échec de démarrage d’un tour Codex). Rustfmt, Clippy avec avertissements refusés et tests du workspace complet passent dans Docker. Tests JavaScript, compilation du front et suite Playwright validés, dont la conservation des brouillons entre onglets et vue partagée ; reprise Claude testée avec un dossier de configuration personnalisé.

Le réseau du shell local ne permettait ni le clonage Git ni l’accès au registre npm ; Rust, Cargo et les outils de développement GTK/WebKitGTK n’y étaient pas installés ; les bibliothèques nécessaires à l’exécution sont présentes. Le connecteur GitHub a permis de publier le code et de vérifier sa compilation sur les runners Linux. L’application de bureau n’a donc pas été lancée interactivement sur ce poste.

## Essais restant à effectuer

- Parcours interactif natif : ouverture d’un dossier, édition, terminal, sauvegarde, fermeture avec buffers modifiés et restauration des onglets.
- Lancement et reprise réels de Codex et Claude Code ; mise à jour du plan via leur connexion MCP, plusieurs agents et passations.
- Coffre Secret Service et connexions à des comptes GitHub/GitLab, y compris jetons expirés, accès refusés et indisponibilité réseau.
- Charge sur de gros dépôts, mémoire et budgets de démarrage/recherche. Les valeurs du plan restent des objectifs, pas des mesures obtenues.
- Lancement interactif sur Pop!_OS 22.04 et les autres distributions Linux ; aucun support macOS ou Windows annoncé pour cette version.
- Premier passage distant du workflow `release.yml` et publication d’une GitHub Release. Les contrôles de l’AppImage ont été exécutés localement dans Docker.

## Reproduire les contrôles

Le 2026-11-25, le choix du modèle a été vérifié sans lancer de requête d’inférence : Claude Code renvoie son catalogue lors de l’initialisation et confirme `set_model` ; Codex renvoie son catalogue via `model/list`. Les tests de protocole couvrent la confirmation ou le refus côté Claude, la pagination côté Codex, et la transmission du modèle choisi à `turn/start`. Les parcours Playwright vérifient les listes propres à chaque fournisseur et la conservation du choix par conversation.

```sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:ui
python3 -m unittest discover -s tests -p 'test_install_*.py' -v
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
cargo test --locked --manifest-path src-tauri/Cargo.toml --workspace
cargo clippy --locked --manifest-path src-tauri/Cargo.toml --workspace --all-targets
npm run package -- --bundles deb
node scripts/check-package.mjs
```

Les prérequis Linux sont détaillés dans le README. Le paquet est disponible dans les artefacts du workflow, sans constituer une publication de version stable.


### Composants React

`npm run test:components` exécute Vitest avec jsdom et Testing Library ; cette suite est aussi incluse dans `npm test`.
`ChoicePicker` et `ChoiceGroup` sont partagés entre les modèles, les modes et les préférences.
Les tests isolés couvrent sélection, état désactivé, fermeture, focus et navigation clavier.
Les tests Playwright conservent les vérifications de branchement aux conversations, de persistance et de parcours.
Un test de composant ne remplace pas la validation visuelle native ni les parcours métier.
