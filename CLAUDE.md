# Galeata — guide pour les agents

IDE local **Linux uniquement** (Tauri 2 + Rust, React 19 + TypeScript + Vite) pour travailler avec Codex / Claude Code. Voir `README.md`, `docs/fr/mcp.md` (contrat MCP) et `docs/fr/validation.md` (ce qui est prouvé ou non).

## Architecture

- `src-tauri/src/lib.rs` : `State::dispatch(method, args, agent)` est l'**unique point d'entrée**, utilisé par l'UI (commande Tauri `request`, `agent=false`) et par MCP (`agent=true`). Les mutations du projet original (fichiers, git, terminal, remote, préférences) restent réservées à l’interface par `if !agent`. Les outils `mission.*` autorisent uniquement une orchestration bornée liée à la conversation : copie privée, exécution isolée et déclaration explicite de fin par le pilote. `mission.propose_integration` intègre alors tous les changements sans conflit ni buffers modifiés, puis nettoie la copie ; les exécutants ne peuvent pas déclencher cette opération. Un simple `turnCompleted` ne suffit jamais. La déclaration reprend aussi les journaux interrompus, avec revalidation et versions conservées. Les conflits non fusionnables sont délégués dans la copie ; le pilote renouvelle la déclaration avec `resolutionId` et l’empreinte actuelle de `mission.results`. Les tentatives sont bornées et les exécutants ne peuvent pas intégrer. La coordination reste séquentielle (un exécutant par conversation). Un nouvel outil MCP doit être déclaré dans `mcp.rs::tools()` (schéma strict, `additionalProperties: false`) **et** documenté dans `docs/fr/mcp.md`.
- Modules : `workspace.rs` (confinement des chemins, écriture avec `stamp` anti-écrasement, recherche rg, `run_outcome` borné en temps/taille), `git.rs`, `store.rs` (SQLite : plans révisionnés, événements, préférences ; mise à jour du plan et son événement dans la même transaction), `terminal.rs` (PTY, injection de la config MCP), `sessions.rs`, `remote.rs` (jetons dans Secret Service uniquement), `bin/galeata-mcp.rs` (passerelle stdio → socket Unix).
- `src-tauri/crates/agent-protocol` : bibliothèque pure (sans Tauri) qui pilote Claude Code (`-p` stream-json) et Codex (`app-server`), les normalise en `AgentEvent` et gère le processus. Testable sans GTK : `cargo test -p galeata-agent-protocol`. Fixtures : `tests/fixtures/agents/`, regénérées par `scripts/capture-agent-protocol.mjs`.
- **Performance d'abord** : c'est le critère de tous les choix techniques (filtrer et regrouper au plus près de la source, bornes de taille, pas de re-rendu global).
- Front : `src/App.tsx` (gros composant principal), `src/api.ts` (`request()` vers Tauri, ou **mode aperçu navigateur** avec données factices si hors Tauri), `src/components/`.

## Règles

- Code, commentaires, commits : anglais (Conventional Commits : `feat:`, `fix:`, `test:`…). Interface : anglais par défaut, français, espagnol, portugais brésilien et allemand disponibles, avec exceptions par domaine dans les préférences. Extraire tout texte utilisateur dans les catalogues de `src/i18n/` avec les mêmes clés et paramètres dans les cinq langues ; conserver les références des messages stockés et traduire à l’affichage. Les erreurs Rust utilisent un code stable et des paramètres dans `src/i18n/errors.json`. Les menus internes de Monaco restent anglais ; les contenus utilisateur et sorties externes gardent leur langue. Exécuter `npm run i18n:check`. Les pages d’entrée `README.md`, `CONTRIBUTING.md`, `SECURITY.md` et la navigation du wiki sont en anglais en priorité, avec un lien vers le français. Documentation : modifier uniquement `docs/fr/` ; `docs/en/`, `docs/es/`, `docs/pt-BR/` et `docs/de/` sont générés automatiquement avec Argos Translate. Voir `docs/fr/translation.md`. Ne pas modifier directement les guides traduits ; corriger la source, le glossaire ou les fragments relus dans `docs/reviewed-translations.json` et régénérer les quatre langues.
- Commandes système : arguments structurés, jamais de concaténation dans un shell ; durée et taille de sortie bornées.
- Provenance : une vérification rapportée par un agent reste `agent_reported` ; seul `verification.run` produit `galeata_observed`. Ne pas confondre `done` et « vérifié ».
- Pas de secret en clair, pas de stockage de jeton hors du coffre système.
- Ne pas découper/refactorer `App.tsx` sans que la tâche l'exige.

## Internationalisation obligatoire

- Toute fonctionnalité ou correction livrée doit être complète en **anglais (`en`), français (`fr`), espagnol (`es`), portugais brésilien (`pt-BR`) et allemand (`de`)**. L’anglais reste la langue par défaut et de secours ; le repli ne dispense jamais de fournir une traduction.
- Pour chaque texte ajouté ou modifié, mettre à jour les cinq catalogues du domaine dans `src/i18n/` : mêmes clés, paramètres et sens. Inclure les menus, dialogues, erreurs, notifications, attributs d’accessibilité, infobulles et validations. Conserver les noms techniques, contenus utilisateur et sorties externes.
- Les composants partagés suivent le domaine appelant. Les messages conservés dans l’état ou le stockage gardent une référence et sont traduits au rendu. Pour une erreur native, conserver le code stable et les cinq traductions de `src/i18n/errors.json`.
- Vérifier les libellés allemands longs, le retour à la ligne, les champs et boutons en fenêtre étroite ; utiliser les variables de `src/ui-tokens.css`. Conserver les saisies et le focus lors d’un changement de langue.
- Documentation : modifier les sources de `docs/fr/`, puis lancer `npm run docs:translate` et inclure les quatre versions générées et leurs caches dans le même changement. Ne pas publier une évolution avec des guides traduits périmés.
- Avant le commit et la MR : `npm run i18n:check`, `npm test` et `npm run docs:check-translations`, puis les tests métier ou navigateur pertinents. La CI bloque les clés/paramètres manquants et les guides traduits périmés sans télécharger de modèle. Remplir la checklist multilingue du template MR/PR.

## Merge requests et pull requests

- Toute création ou mise à jour de MR/PR doit utiliser un modèle du dépôt : standard pour une fonctionnalité ou un changement mixte, correction pour un bug, maintenance pour la documentation, les dépendances, la CI, les tests seuls ou un refactoring sans changement fonctionnel.
- GitHub : `.github/pull_request_template.md` (standard, par défaut), `.github/PULL_REQUEST_TEMPLATE/correction.md` ou `.github/PULL_REQUEST_TEMPLATE/maintenance.md`. GitLab : `.gitlab/merge_request_templates/Default.md`, `Correction.md` ou `Maintenance.md`. Les modèles des deux plateformes doivent rester identiques pour chaque type.
- Lire le modèle choisi avant de rédiger le corps, y compris avec un outil MCP, `gh` ou `glab` : ne pas supposer que l'outil applique le modèle automatiquement. Pour une CLI, utiliser un fichier temporaire et `--body-file` avec `gh`, ou `--description` avec `glab`, en préservant les vrais retours à la ligne.
- Garder tous les titres de rubrique et leur ordre, rédiger en anglais ou en français, remplacer les indications du modèle par des faits et supprimer les commentaires d'aide. Écrire « N/A » ou « Sans objet » avec une raison courte si une rubrique ne s'applique pas. Pour une MR simple, une phrase par rubrique suffit.
- Décrire le résultat final : problème concret, comportement obtenu, périmètre, vérifications et risques. Pour une correction, préciser la reproduction et le comportement avant/après. Pour une maintenance, préciser l'objectif technique et les effets éventuels sur l'usage.
- Rapporter uniquement les vérifications réellement exécutées avec leur résultat ; indiquer explicitement celles non exécutées et pourquoi. Ne pas présenter une vérification locale comme un résultat CI ni cocher une case sans preuve. Adapter la description après toute évolution du périmètre.
- Le titre suit Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`…). Le corps conserve le même format pour les trois types. Voir le [guide de contribution](docs/fr/contributing.md#format-des-mrpr).

## Garde-fou d’architecture (#193)

- Exécuter `node scripts/check-architecture.mjs` après `npm ci` (Cargo disponible). La [carte technique](scripts/architecture/OWNERS.md) fixe les propriétaires, règles et limites. Enlever une dette supprimée de la baseline ; jamais l’élargir pour faire passer la CI.
- Pour toute PR touchant une frontière : préciser contrat/propriétaire, vérification indépendante, nouvelles dépendances/coûts, migration/retour arrière et mesures avant/après si pertinentes. Pas de nouveau contournement du dépôt commercial.

## Vérification

Rust est installé en local via rustup dans `~/.cargo/bin` (ajouter au PATH si besoin : `export PATH=$HOME/.cargo/bin:$PATH`).

```sh
npm ci
npm test                 # tests JS (Node 24)
npm run build            # tsc + vite
npm run test:ui          # Playwright (après npx playwright install chromium)
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
cargo test --locked --manifest-path src-tauri/Cargo.toml --workspace
cargo clippy --locked --manifest-path src-tauri/Cargo.toml --workspace --all-targets
python3 -m unittest discover -s tests -p 'test_install_*.py' -v
npm run desktop          # lancement natif (nécessite les libs GTK/WebKit du README)
```

La CI (`.github/workflows/ci.yml`) exécute la même batterie sur Ubuntu 22.04/24.04.

**Après chaque modification** : `sh scripts/install-local.sh`. Le script compile dans Docker (Ubuntu 22.04, sans dépendance sur le poste) et installe avec `install.sh`, pour que l'utilisateur puisse tester tout de suite. Indiquer ensuite s'il faut relancer Galeata. Sans GTK sur le poste, la partie Rust se vérifie avec `sh scripts/build-linux-docker.sh check`.

## Variables de style

Les valeurs communes de typographie, espacement, arrondi, dimensions des contrôles et icônes se définissent dans `src/ui-tokens.css`. Les réutiliser dans toutes les vues ; éviter de réintroduire ces valeurs en dur. Les composants canvas (Monaco, terminal) lisent les valeurs avec `src/uiTokens.ts`, sans recopier de constantes. Les préférences utilisateur et la géométrie dynamique des panneaux restent prioritaires. Les tests `tests/ui-tokens.test.mjs` contrôlent les déclarations CSS et les références aux variables.

## Icônes

Toutes les icônes d’interface, présentes et futures, utilisent exclusivement les **Doodle Icons de Khushmeen** (https://khushmeen.com/icons, CC0), conservées dans `public/icons/`. Utiliser `src/components/Icon.tsx` et les noms de `src/doodleIcons.ts` ; compléter les alias sémantiques au besoin. Ne pas introduire de tracés SVG maison, d’emoji ou de caractères Unicode comme icônes, ni une autre bibliothèque. Les illustrations, le logo de marque et le contenu des utilisateurs ne sont pas des icônes d’interface. Les icônes internes de Monaco sont remplacées par les masques de `src/doodle-monaco.css`.

La mascotte animée est explicitement exclue de toute migration d’icônes : préserver son apparence, ses sprites, ses animations et son affichage de secours.
