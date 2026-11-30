[English](../en/mcp.md) · [Français](mcp.md) · [Español](../es/mcp.md) · [Português (Brasil)](../pt-BR/mcp.md) · [Deutsch](../de/mcp.md)

# MCP interne

## Connexion

Le binaire `galeata-mcp` parle JSON-RPC MCP sur stdin/stdout, avec un message JSON par ligne. Il transmet les appels au socket Unix du processus Galeata. Les diagnostics vont sur stderr.

```json
{
  "mcpServers": {
    "galeata": {
      "command": "/chemin/vers/galeata-mcp",
      "args": ["--socket", "/chemin/vers/mcp-PID.sock", "--workspace", "IDENTIFIANT_DU_PROJET"]
    }
  }
}
```

La configuration réelle est visible dans les préférences. Les agents lancés depuis Galeata reçoivent leur configuration en arguments : `-c mcp_servers.galeata…` pour Codex, `--mcp-config` pour Claude Code. Les configurations globales des utilisateurs ne sont pas réécrites. Une session lancée avant un redémarrage doit être relancée depuis l’IDE pour recevoir le nouveau socket.

Le socket est dans un répertoire de mode `0700` et possède le mode `0600`. Une passerelle est liée à l’identifiant du projet. Elle refuse les appels si le dossier actif a changé. L’IDE interdit le changement de projet tant que des terminaux restent en cours.

## Contrat initial

| Outil                    | Arguments essentiels                                               | Résultat                                             |
| ------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| `checks.status` | Aucun | Contrôles existants, états et indicateur `stale` |
| `checks.output` | `id`, `checkId` | Sortie bornée d’un contrôle existant |
| `activity.list` | `limit?`, `offset?`, `kind?`, `sessionId?` | `items`, `nextOffset`, limités à la conversation |
| `session.get_handoff` | `sessionId?` | Dernière passation de la conversation ou `null` |
| `editor.get_context` | `includeContent?` | Contexte partagé ou `shared: false` |
| `plan.patch` | `revision`, `operations`, `objective?`, `document?` | Plan modifié atomiquement |
| `activity.claim_files` | `sessionId`, `paths`, `ttlSeconds?`, `claimId?` | Réservation temporaire et identifiant de renouvellement |
| `activity.release_files` | `sessionId`, `paths`, `claimId` | Libération des fichiers de cette réservation |
| `activity.list_claims` | Aucun | Réservations actives du projet, sans identifiant de libération |
| `code.symbols` | `path`, `query?` | Symboles du fichier, ou recherche dans le projet avec `query` |
| `code.definition` | `path`, `line`, `column` | Définitions dans le projet |
| `code.references` | `path`, `line`, `column`, `includeDeclaration?` | Références dans le projet |
| `code.diagnostics` | `path` | Instantané de diagnostics disponibles |
| `workspace.search_files` | `query`, `offset?`                                                 | `items`, `nextOffset`                                |
| `workspace.search_text`  | `query`, `offset?`                                                 | Fichier, ligne, texte et prochaine page              |
| `workspace.get_context`  | Aucun                                                              | Projet, Git, plan, AGENTS.md / CLAUDE.md à la racine |
| `git.get_status`         | Aucun                                                              | Branche et changements locaux                        |
| `git.get_diff`           | `path`, `staged?`                                                  | Versions originale/modifiée et patch                 |
| `plan.get`               | Aucun                                                              | Objectif, étapes et révision                         |
| `plan.update_step`       | `revision`, `id`, `status`, `note?`                                | Nouveau plan                                         |
| `plan.set`               | `revision`, `objective`, `steps`, `document?`                      | Nouveau plan (étapes inchangées gardent leur état)   |
| `plan.propose_change`    | `revision`, `reason`, `objective`, `steps`                         | Proposition à examiner dans l’activité               |
| `activity.report`        | `message`, `sessionId`, `status`, `parentId?`, `files?`, `stepId?` | Événement daté                                       |
| `verification.record`    | `message`, `command`, `exitCode`, `stepId?`, `sessionId?`          | Rapport déclaré                                      |
| `session.save_handoff`   | `message`, `sessionId`, `nextAction`, `stepId?`                    | Passation persistée                                  |
| `ui.open_file`           | `path`, `line?`                                                    | Demande d’affichage                                  |
| `ui.show_diff`           | `path`, `staged?`                                                  | Demande d’affichage                                  |

Les états d’étape sont `pending`, `in_progress`, `blocked`, `done`. Les états d’activité sont `running`, `blocked`, `done`. Les recherches utilisent `rg` et les lectures Git utilisent `git`, avec des arguments structurés et une exécution bornée. Les outils `code.*` peuvent démarrer les serveurs de langage autorisés dans les préférences du projet. Aucun outil ne permet un push Git, une écriture directe de fichier, un lancement de terminal ou l’accès au coffre de jetons. Les limites sont détaillées dans le [guide de sécurité](security.md) et les flux de données dans la [politique de confidentialité](privacy.md).

### Annotations des outils

Chaque outil déclare explicitement les quatre booléens de la [spécification MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations) :

| Outils | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` |
| --- | --- | --- | --- | --- |
| `workspace.search_files`, `workspace.search_text`, `workspace.get_context`, `git.get_status`, `git.get_diff`, `plan.get`, `checks.status`, `checks.output`, `activity.list`, `session.get_handoff`, `editor.get_context`, `activity.list_claims` | `true` | `false` | `true` | `false` |
| `plan.set`, `plan.update_step`, `plan.patch`, `activity.claim_files`, `activity.release_files` | `false` | `true` | `false` | `false` |
| `plan.propose_change`, `activity.report`, `verification.record`, `session.save_handoff`, `ui.open_file`, `ui.show_diff` | `false` | `false` | `false` | `false` |
| `code.symbols`, `code.definition`, `code.references`, `code.diagnostics` | `false` | `false` | `false` | `true` |

Les modifications du plan et des réservations peuvent remplacer des données existantes. Les autres écritures ajoutent un événement ou demandent un affichage. Les outils sémantiques peuvent démarrer un processus configuré et lui transmettre un document : ils ne sont donc pas annoncés comme des lectures sans effets ni comme un environnement fermé. Ces annotations décrivent les effets ; les contrôles d’accès restent appliqués par le serveur.

## Contrôles, activités et reprise

`checks.status` et `checks.output` consultent uniquement les contrôles déjà lancés depuis l’IDE. Les huit dernières exécutions sont disponibles ; les sorties conservées sont bornées à 16 Kio par contrôle. `stale` indique qu’une modification du projet ou un redémarrage rend le résultat antérieur au contexte courant. Ces outils ne créent pas de preuve `galeata_observed` et n’exécutent pas de commande. Une sortie peut contenir les textes produits par votre programme : le client MCP et son fournisseur peuvent y accéder.

`activity.list` filtre la conversation avant pagination : 20 événements par défaut, 50 maximum, réponse bornée à 256 Kio. `nextOffset` permet de poursuivre la lecture. Pour les très gros événements de plan, `data.truncated: true` remplace le détail ; consulter `plan.get` pour le plan courant. `session.get_handoff` recherche directement la dernière passation, même si plus de 100 événements ont été enregistrés depuis. Il ne lit pas une autre conversation. Les passerelles anciennes sans conversation consultent seulement le contexte historique du projet.

## Partager le contexte éditeur

Dans **Préférences → Général → Contexte des agents**, activer « Partager le contexte éditeur avec les agents » pour le projet courant. Ce choix est désactivé par défaut, stocké localement et réservé à l’interface. Le MCP ne peut pas l’activer.

`editor.get_context` retourne le fichier actif, les métadonnées des buffers et la plage sélectionnée. Avec `includeContent: true`, il inclut aussi le texte des buffers et de la sélection, y compris les modifications non enregistrées. Au plus 20 buffers sont publiés, avec priorité au fichier actif puis aux fichiers modifiés : 16 000 unités UTF-16 par buffer, 32 000 au total et 4 000 pour la sélection. `truncated` signale les limites atteintes. Le backend refuse les publications dépassant 256 Kio et les chemins hors projet. Sans publication depuis 30 secondes, la réponse indique `available: false` ; un rafraîchissement a lieu toutes les 10 secondes et après les changements de l’éditeur. Le contenu n’est pas enregistré dans SQLite. Désactiver le partage efface l’instantané du backend.

## Modifier le plan sans le renvoyer entièrement

`plan.patch` accepte de 1 à 100 opérations, appliquées dans leur ordre :

- `add` : `id`, `title`, éventuellement `status`, `note`, `beforeId`.
- `update` : `id`, puis les champs `title`, `status` ou `note` à modifier.
- `move` : `id`, avec `beforeId` pour insérer avant une autre étape ; sans destination, placer à la fin.
- `remove` : `id` à supprimer explicitement, y compris une étape terminée si sa suppression est souhaitée.

```json
{"revision":5,"operations":[{"op":"add","id":"tests","title":"Vérifier le correctif"},{"op":"update","id":"lecture","status":"done"},{"op":"move","id":"tests","beforeId":"livraison"}]}
```

Les champs non ciblés et l’historique des autres étapes sont conservés. Une opération invalide annule tout le lot, sans événement ajouté ni révision consommée. Une révision périmée produit `REVISION_CONFLICT` ; relire avant de réessayer.

## Réserver des fichiers entre agents

`activity.claim_files` réserve de 1 à 100 chemins de fichiers, existants ou à créer dans un dossier existant. La durée est de 900 secondes par défaut, entre 30 et 3 600 secondes. L’acquisition du lot est atomique ; un conflit retourne `FILE_CLAIM_CONFLICT` sans réservation partielle. Les chemins sont normalisés pour détecter aussi les alias par lien symbolique.

Conserver le `claimId` renvoyé. Le passer avec le même `sessionId` permet de renouveler ou d’étendre la réservation dans la même conversation. `activity.release_files` exige ces deux identifiants et les chemins à libérer. Les identifiants de libération ne sont pas exposés par `activity.list_claims`. Au plus 500 fichiers sont réservés par projet ; les réservations expirées cessent de bloquer les autres agents et sont nettoyées à la prochaine mutation. Elles restent persistées à la fermeture pour conserver leur durée restante.

Les réservations sont **coopératives** : elles signalent une collision entre agents, sans bloquer les écritures du terminal ou de l’éditeur. La liste porte sur toutes les conversations du projet et contient les chemins, sessions propriétaires et dates d’expiration. Elle ne contient ni messages ni passations des autres conversations.

## Navigation sémantique

Activer séparément « Autoriser la navigation sémantique des agents » dans les préférences du projet. Les serveurs locaux doivent être installés et leur configuration reste celle de l’éditeur. Le client MCP ne choisit ni un exécutable, ni des arguments de processus, ni une méthode LSP arbitraire. Les processus configurés restent des programmes de confiance disposant de leurs propres accès, y compris réseau.

Les quatre outils `code.*` utilisent des sessions LSP distinctes de celles de l’éditeur. Ils lisent le fichier sur disque, ou un buffer partagé complet lorsqu’il est disponible ; `source` indique `disk` ou `editor`. Un buffer tronqué n’est pas utilisé pour l’analyse. Les lignes et colonnes d’entrée commencent à 1, les colonnes suivent UTF-16 ; les plages de sortie conservent les conventions LSP, à partir de 0. Les résultats sont normalisés, limités à 200 éléments et aux fichiers du projet. `truncated` signale une limite atteinte. Les réponses du serveur et les champs texte sont bornés.

Les diagnostics sont un instantané asynchrone (`snapshot: true`) : une liste vide ne prouve pas que le serveur a terminé son analyse. Désactiver l’autorisation sémantique arrête les serveurs dédiés au MCP. Aucun de ces outils n’applique une modification, un renommage ou une action de code.

## Cohérence

Lire `plan.get` avant de modifier une étape. Passer la révision lue à `plan.update_step`. Un écart produit une erreur `REVISION_CONFLICT` ; relire et réconcilier avant de retenter. Ne pas réessayer avec une révision devinée.

Les agents lancés depuis Galeata reçoivent une consigne (`--append-system-prompt` pour Claude Code, `developerInstructions` pour Codex) : tenir le plan à jour sans qu’on le leur demande, avec `plan.set` à chaque nouvelle tâche ou changement d’objectif (et le plan détaillé en markdown dans `document`), puis `plan.update_step` au début et à la fin de chaque étape. Ces outils sont autorisés d’office (`--allowedTools mcp__galeata` ; Codex : `mcp_servers.galeata.default_tools_approval_mode="approve"`). Un plan repris de l’historique d’une conversation porte `tracked: false` et `proposedAt` : son avancement n’a pas été suivi, et l’agent repris doit indiquer l’état réel des étapes à son prochain message. Le premier changement d’état réel retire ce marqueur. `plan.propose_change` reste disponible pour soumettre un changement à validation. Son acceptation utilise sa révision de base : si le plan a évolué entre-temps, une proposition actualisée est nécessaire. La mise à jour du plan et son événement d’historique sont écrits dans la même transaction SQLite.

`verification.record` produit toujours un rapport `agent_reported`. Il ne peut pas certifier une exécution observée par Galeata. Le statut `done` est une déclaration de l’auteur, indépendante des vérifications.

## Limites de transport

Négociation des versions `2024-11-05`, `2025-03-26`, `2025-06-18`. Outils uniquement : pas de ressources, prompts, streaming HTTP ou abonnements MCP en première version. La compatibilité avec les versions exactes des clients reste à tester.

Messages d’entrée limités à 1 Mio, réponses de passerelle à 4 Mio, événements à 128 Kio, recherches à 200 résultats par page. Le serveur accepte au plus 16 connexions simultanées. Les notifications sans identifiant ne reçoivent pas de réponse. Les erreurs d’exécution d’outil utilisent `isError: true`.

### Plans par conversation

Les agents lancés dans Galeata reçoivent une passerelle MCP liée à leur conversation (`--conversation`). Les appels de plan sont résolus côté serveur vers ce contexte, indépendamment de l’onglet affiché. Le plan est conservé à la reprise grâce à l’identifiant de session du fournisseur. Les anciennes passerelles sans contexte gardent le plan historique du projet, sans le recopier dans les nouvelles conversations.

La checklist évolue après chaque message : ajout des nouvelles tâches sans doublons, conservation des tâches terminées, réouverture des corrections et avancement déclaré pendant le travail. Une case cochée reste une déclaration de réalisation.

### Suivi des sous-agents

Les déclarations reçues via une passerelle liée à une conversation portent un `conversationScope` ajouté par Galeata. `activity.list` côté interface peut être filtré par `conversationId` ; cette identité est résolue côté serveur vers le contexte persistant de la conversation. Les anciennes déclarations sans contexte ne sont pas attribuées arbitrairement à une conversation.

Les événements normalisés `toolInput` conservent les arguments des délégations pour afficher la consigne initiale complète. Le pied du champ de message ouvre une fenêtre avec un onglet par sous-agent actif, ses tâches déclarées et ses comptes rendus. Les terminés restent accessibles avec « Inclure les terminés ». Une donnée absente reste signalée comme non transmise.

`activity.report` accepte aussi `name`, `initialPrompt` et `tasks` (tableau de textes). Le pilote conserve l’identité du sous-agent et indique son `parentId` ; la liste `tasks` décrit son travail en cours et peut être vidée à la fin.
