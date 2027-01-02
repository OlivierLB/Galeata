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

## macOS Apple Silicon (développement)

Port de développement sur Apple Silicon uniquement. Prérequis : macOS 13 minimum, outils Xcode, Homebrew, Node.js 24+, Rust stable, Git et ripgrep.

```sh
xcode-select --install
brew install node@24 ripgrep
export PATH="/opt/homebrew/opt/node@24/bin:$HOME/.cargo/bin:$PATH"
rustup target add aarch64-apple-darwin
npm ci
npm run doctor
npm run package -- --target aarch64-apple-darwin --bundles app
open src-tauri/target/aarch64-apple-darwin/release/bundle/macos/Galeata.app
```

Installez et authentifiez Codex et Claude Code séparément. Les binaires sont recherchés dans le `PATH` et les emplacements habituels des outils utilisateur et de Homebrew. Les jetons sont stockés uniquement dans le trousseau Apple (`Apple Keychain`).

La CI doit vérifier que l’application et la passerelle `MCP` utilisent l’architecture `arm64`. Sur le M2, tester le démarrage depuis Finder et Terminal. Vérifier l’éditeur, Git, le terminal, les agents, l’intégration isolée et la reprise des sessions. Distribution publique, signature et notarisation Apple : hors périmètre.

Les compteurs GPU Linux et le choix du rendu logiciel ne sont pas disponibles sous macOS. Les compteurs de processus sont partiels. Après arrêt de WKWebView, la récupération exige une confirmation avant d'arrêter les activités et de recharger l'interface.

## Cycle de publication

Le cycle est appliqué par `branch-policy.yml`, selon les décisions des [PR #66](https://github.com/OlivierLB/Galeata/pull/66), [#68](https://github.com/OlivierLB/Galeata/pull/68) et [#69](https://github.com/OlivierLB/Galeata/pull/69). La présence du tag définit la version, même si les binaires ne sont pas encore publiés.

1. Avant le premier tag `vX.Y.Z`, les PR ciblent `main`. Ensuite, les contributions ciblent la branche `release/X.Y.Z` de plus petite version supérieure au dernier tag. Les branches de travail partent de cette branche de préparation. Seule cette branche du dépôt officiel peut cibler `main`.
2. Intégrer toutes les contributions prévues dans la branche de préparation, y compris les résultats des copies privées via le pilote des missions. Aligner la version dans `package.json`, la racine de `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` et l’entrée de l’application dans `src-tauri/Cargo.lock`. La bibliothèque interne conserve son propre numéro de version.
3. Régénérer les quatre langues depuis `docs/fr/`, puis exécuter les contrôles de `CLAUDE.md`, dont l’installation locale. Ouvrir la PR de préparation vers `main` avec le modèle du dépôt et attendre la réussite des contrôles requis. Les protections imposent notamment `frontend`, `native` et `branch-policy` ; ne pas les contourner.
4. Fusionner cette PR, puis vérifier que le commit à publier est sur `main`, contient toutes les contributions prévues et porte la version attendue. Créer et pousser le tag `vX.Y.Z` sur ce commit intégré, jamais sur une copie privée ou un état incomplet. Ne pas déplacer un tag existant.
5. Le workflow `release.yml` vérifie la version et l’appartenance à `main`, construit l’AppImage et le `.deb` sur Ubuntu 22.04, puis teste l’installation et le démarrage sur Ubuntu 22.04 et 24.04. Le relais de crash doit être configuré pour une publication par tag. Après ces contrôles, il publie les paquets, `VERSION`, `SHA256SUMS` et les attestations de provenance. Vérifier la réussite du workflow et les quatre fichiers de la Release ; la création du tag seule ne prouve pas une publication réussie.
6. Le workflow `release-branch-cleanup.yml` retire la branche correspondante au tag uniquement si tous ses commits sont conservés dans le tag et si ce tag appartient à `main`. Il refuse une branche modifiée pendant la vérification. La suppression se déclenche au tag, indépendamment de la réussite de la publication ; en cas d’échec, conserver le tag et diagnostiquer le workflow avant de reprendre.
7. Pour le cycle suivant, choisir explicitement la prochaine version, créer sa branche de préparation depuis `main` et actualiser les quatre cibles de `.github/dependabot.yml` vers cette branche par une PR. Le prochain numéro n’est pas déduit automatiquement. Vérifier le ciblage des nouvelles contributions et des mises à jour de dépendances.

Une répétition sans publication est possible avec `gh workflow run release.yml --ref release/X.Y.Z` : la compilation et les tests de démarrage s’exécutent, sans créer de Release. Après une publication, vérifier aussi les workflows du wiki et du site public ; voir le [guide de publication](publication.md).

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
