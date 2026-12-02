[English](../en/development.md) · [Français](development.md) · [Español](../es/development.md) · [Português (Brasil)](../pt-BR/development.md) · [Deutsch](../de/development.md)

# Développer et compiler

Prérequis : Node.js 24+, Rust stable avec Cargo, Git, ripgrep et les dépendances Linux de Tauri 2. Sous Ubuntu/Debian :

```sh
sudo apt-get update
sudo apt-get install build-essential pkg-config libwebkit2gtk-4.1-dev libgtk-3-dev libssl-dev libdbus-1-dev libayatana-appindicator3-dev librsvg2-dev ripgrep
```

Installer Rust depuis son installateur officiel si nécessaire, puis :

```sh
git clone https://github.com/OlivierLB/Galeata.git
cd Galeata
npm ci
npm run doctor
npm run desktop
```

`npm run desktop` compile l’interface et la passerelle MCP, puis lance Tauri avec Vite. Aucun compte Galeata n’est nécessaire. Codex et Claude Code sont facultatifs : installez-les et authentifiez-les séparément pour les utiliser ici.

```sh
npm run dev       # Aperçu navigateur, données d’exemple explicitement identifiées
npm run build     # Vérification TypeScript et compilation de l’interface
npm test          # Tests du domaine et de l’aperçu (Node 24)
npm run test:ui   # Parcours Playwright, après npx playwright install chromium
cargo test --locked --manifest-path src-tauri/Cargo.toml
npm run package  # Compilation et paquets Linux .deb / AppImage
```

Publier une version : aligner `version` dans `package.json`, `src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml`, puis pousser un tag `vX.Y.Z`. Le workflow `release.yml` construit l’AppImage et le `.deb` sur Ubuntu 22.04, teste `install.sh` et le démarrage de l’application dans des conteneurs Ubuntu 22.04 et 24.04 vierges, puis publie la Release. Lancé à la main (`gh workflow run release.yml`), il fait tout sauf publier.

Les fixtures de protocole des agents (`tests/fixtures/agents/*.jsonl`) se régénèrent avec les CLI installées et authentifiées. Le script consomme un peu de quota, conserve les fixtures existantes sauf `--force` et retire chemins personnels, e-mails, outils et configuration privée :

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` vérifie comment les CLI voient les outils MCP de Galeata, avec un serveur factice qui journalise les appels, sans toucher à l’application. Par exemple, pour savoir si Codex appelle les outils sans demander d’autorisation et suit la consigne de tenue du plan :

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

La version navigateur ne peut ni accéder aux fichiers locaux, ni exécuter de terminal, ni connecter un service. Elle présente l’interface avec un projet d’exemple. Son plan de démonstration est conservé dans le stockage du navigateur, indépendamment de SQLite.

## Ressources et budgets mémoire

Le bouton Ressources dans la barre d’état ouvre le suivi RAM, CPU et GPU. La mesure porte sur le processus Galeata et ses descendants actuels, dont WebKit, les agents, les terminaux et les serveurs de langage. Elle est actualisée toutes les deux secondes pendant l’affichage du panneau, puis suspendue lorsque la fenêtre est masquée ou le panneau fermé. L’historique graphique conserve au maximum trente mesures.

La RAM est la somme des mémoires résidentes RSS : les pages partagées peuvent être comptées plusieurs fois. Le CPU est calculé par différence des compteurs Linux, avec 100 % pour un cœur ; la première mesure est indisponible. Le tableau affiche au plus cent processus, triés par RAM. Les processus détachés et ceux devenus enfants d’un autre processus ne font plus partie du périmètre.

Les mesures GPU utilisent les compteurs DRM disponibles dans les fichiers Linux `fdinfo`. Les descripteurs dupliqués d’un même client et périphérique sont dédupliqués. L’activité est une somme des temps des moteurs GPU et peut dépasser 100 % ; elle ne représente pas un pourcentage global d’occupation de la carte. La VRAM peut être partielle et certains pilotes ne publient aucun compteur compatible. Une valeur indisponible est affichée explicitement, jamais remplacée par zéro. Aucune commande externe ni installation de pilote n’est déclenchée.

Chaque conversation vise un budget de deux cents éléments ou quatre Mio estimés en mémoire. Les anciens éléments terminés sont enregistrés dans SQLite avant leur éviction, puis consultables par pages de cinquante éléments. Les messages en cours, outils actifs et demandes à traiter sont conservés ; ce budget est donc souple. Un échec de stockage conserve les originaux en mémoire et affiche un avertissement. Une page historique remplace la précédente afin de limiter la mémoire de consultation. Le cache local peut contenir du texte et des images ; fermer explicitement une conversation supprime son cache après les écritures en cours. Les archives laissées par un arrêt de l’application restent dans sa base locale.

Chaque terminal autorise au maximum 64 Kio de sortie en transit vers xterm. Les octets sont acquittés après traitement, puis la lecture native reprend : une commande bavarde peut donc ralentir plutôt qu’accumuler sa sortie en mémoire. Les terminaux restent actifs dans les onglets masqués ; le curseur cesse de clignoter. Les vues des conversations masquées cessent de recevoir les mises à jour visuelles, sans interrompre les agents ni les files de messages.

Le même panneau permet de choisir le rendu automatique, matériel ou logiciel. Le rendu logiciel peut augmenter le coût CPU. Les réglages de Skia sont appliqués au démarrage : suivre le message demandant de redémarrer Galeata. Le mode automatique conserve le repli logiciel accepté lors d’une récupération après plantage. Ces limites ne constituent pas une mesure de gain RAM ou GPU sur un pilote donné ; comparer les mêmes scénarios avant et après modification.

## Parcours des missions

Le [guide des missions](missions.md) décrit le parcours actuel, la déclaration de fin par le pilote, l’intégration automatique, les conflits et la reprise bornée. Un exécutant séquentiel par conversation est disponible. Les résultats historiques de tests ci-dessus ne prouvent pas à eux seuls ce parcours installé ; les contrôles rapportés par un agent restent `agent_reported`.
