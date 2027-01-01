# Cartographie technique #193

Référence : `f31a86d3090ec045584bf5e61d704141f18f0a6c` (`release/0.3.0`). `graph.json` contient 201 nœuds, 902 arêtes, les propriétaires et le nombre d'importeurs/dépendances par fichier. Les 33 écarts hérités sont des arêtes exactes : 28 cycliques Rust, 4 cycliques TS, 1 accès Tauri hors adaptateur (`App.tsx` → `@tauri-apps/api/window`). Aucun nouveau contournement autorisé.

| Périmètre | Propriétaire du contrat | Dépendances autorisées |
| --- | --- | --- |
| `src/App.tsx`, `src/components/`, `src/agents/` | UI et projections locales (#183/#205) | État, types et adaptateur IPC `src/api.ts`. Aucun import Tauri direct. |
| `src/api.ts` | Transport UI typé (#184) | Tauri et DTO ; aucune nouvelle autorité de mission. |
| `src-tauri/src/lib.rs`, `mcp.rs` | Application native et politique d'accès (#194/#102/#122) | Services propriétaires. UI et MCP partagent `State::dispatch`, pas deux politiques. |
| `src-tauri/src/missions.rs`, `agent_tools.rs` | Orchestration de mission (#194) | Dette historique ; le futur `domain`/`mission-domain` reste indépendant des transports, fournisseurs, stockage concret et OS. |
| `src-tauri/src/store.rs`, `chat_history.rs`, `project_memory.rs` | Persistance et mémoire (#175/#176/#94) | SQLite et ports propriétaires ; ni seconde base ni autorité transport. |
| `src-tauri/src/agents.rs`, `terminal.rs`, `check_runner.rs` | Runtime natif (#196) | Supervision et effets bornés ; un futur découpage conserve l'autorité native. |
| `src-tauri/crates/agent-protocol` | Adaptation protocole (#202/#196) | Normalisation fournisseur, processus, contrats neutres ; aucun import application, mission ou plateforme UI. |
| `src-tauri/src/bin/galeata-mcp.rs` | Passerelle stdio/socket (#122) | Transport uniquement, pas de liaison à l'implémentation d'application. |

Constats : `App.tsx` a 48 dépendances directes, `lib.rs` 29, `missions.rs` 14. `AgentChat` dépend de `MissionContext` et `Subagents`, qui le réimportent. `agents.rs` et `missions.rs` se réimportent dans Rust. Les modèles `State` et méthodes d'effet dans `lib.rs` expliquent plusieurs cycles. Les fonctions de contrôle d'identité/permissions passent par `State::dispatch` et les vérifications de portée de conversation dans `missions.rs`/`mcp.rs`; l'erreur traverse `error.rs` puis `src/i18n/errors.ts`. Ce sont des points de revue, pas une preuve de politiques dupliquées. Les volumes, fan-in/fan-out et risques de verrous ne sont pas des bloqueurs automatiques.

## Vérification

```sh
npm ci
node --test tests/architecture.test.mjs
node scripts/check-architecture.mjs
node scripts/check-architecture.mjs --report > /tmp/galeata-architecture.json
```

La commande utilise Node/Vite et `cargo metadata --offline --locked --no-deps`. En CI #181, `--base <SHA-de-base>` empêche d'élargir la dette. Une dette supprimée est retirée de `baseline.json` dans la même PR. Le graphe historique est régénérable avec `--report` ; ne pas confondre rapport et contrôle. Les exceptions dans `exceptions.json` doivent identifier `rule`, `from`, `to`, `reason`, `reviewer`, `expiresAt` (date UTC inclusive) ; elles exigent une revue humaine réelle. Le contrôle ne valide pas l'identité du reviewer. Pas d'exception pour le dépôt commercial (#267). Aucun package ni processus d'exécution nouveau.

Le parseur TS/TSX est celui de Vite (Oxc). La carte Rust combine Cargo et les références lexicales explicites (`use`, groupes, alias de façade, chemins qualifiés) hors tests inline `cfg(test)` ; les cycles représentent des dépendances de fichiers, pas une preuve de cycle d'exécution. Les imports calculés, macros/génération Rust, chemins de module atypiques, appels indirects, verrouillage et logique métier exigent une revue. #184/#194/#196 stabilisent les ports et noms des futurs modules avant migration, #181 branche le contrôle à la CI. Aucun test de ce script ne remplace les contrôles de compilation, Clippy, permissions, intégration ou vérification native.
