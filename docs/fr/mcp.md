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
| `mission.ensure` | `objective`, `criteria?` | Crée ou retrouve la mission de la conversation |
| `mission.send` | `requestId`, `text` | Envoie une instruction ou correction au même exécutant isolé |
| `mission.interrupt` | Aucun | Interrompt le tour de l’exécutant sans effacer ses fichiers |
| `mission.status` | Aucun | Mission, état et résumé borné ; `null` si absente |
| `mission.results` | Aucun | Fichiers modifiés et empreinte de revue, sans application |
| `mission.propose_integration` | `resolutionId?`, `fingerprint?` | Déclare le travail prêt, intègre tous les changements sûrs et nettoie la copie |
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

Les états d’étape sont `pending`, `in_progress`, `blocked`, `done`. Les états d’activité sont `running`, `blocked`, `done`. Les recherches utilisent `rg` et les lectures Git utilisent `git`, avec des arguments structurés et une exécution bornée. Les outils `code.*` peuvent démarrer les serveurs de langage autorisés dans les préférences du projet. Aucun outil ne permet un push Git, une écriture arbitraire dans le projet original, un lancement de terminal ou l’accès au coffre de jetons. Les outils de mission autorisent une copie privée et une exécution agentique dans cette copie, selon les permissions du fournisseur. Les limites sont détaillées dans le [guide de sécurité](security.md) et les flux de données dans la [politique de confidentialité](privacy.md).

### Annotations des outils

Chaque outil déclare explicitement les quatre booléens de la [spécification MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations) :

| Outils | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` |
| --- | --- | --- | --- | --- |
| `mission.status`, `mission.results`, `workspace.search_files`, `workspace.search_text`, `workspace.get_context`, `git.get_status`, `git.get_diff`, `plan.get`, `checks.status`, `checks.output`, `activity.list`, `session.get_handoff`, `editor.get_context`, `activity.list_claims` | `true` | `false` | `true` | `false` |
| `plan.set`, `plan.update_step`, `plan.patch`, `activity.claim_files`, `activity.release_files` | `false` | `true` | `false` | `false` |
| `mission.ensure`, `mission.interrupt`, `plan.propose_change`, `activity.report`, `verification.record`, `session.save_handoff`, `ui.open_file`, `ui.show_diff` | `false` | `false` | `false` | `false` |
| `mission.send` | `false` | `false` | `false` | `true` |
| `code.symbols`, `code.definition`, `code.references`, `code.diagnostics` | `false` | `false` | `false` | `true` |

`mission.propose_integration` est une écriture destructive (`readOnlyHint: false`, `destructiveHint: true`, `idempotentHint: false`). Les modifications du plan et des réservations peuvent remplacer des données existantes. Les autres écritures ajoutent un événement ou demandent un affichage. Les outils sémantiques peuvent démarrer un processus configuré et lui transmettre un document : ils ne sont donc pas annoncés comme des lectures sans effets ni comme un environnement fermé. Ces annotations décrivent les effets ; les contrôles d’accès restent appliqués par le serveur.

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

## Missions rattachées à la conversation

Les six outils de mission exigent une passerelle liée à une conversation native. Le transport fournit cette identité : le schéma interdit de choisir un autre propriétaire ou un autre identifiant de mission. Les passerelles historiques sans conversation ne peuvent pas les utiliser. Les exécutants isolés ne peuvent pas déléguer récursivement via ces outils, ni modifier le plan du pilote.

`mission.ensure` est le point de création automatique : aucune action de préparation n’est demandée à l’utilisateur. Le contexte de la conversation, conservé lors de sa reprise, retrouve sa copie existante. `mission.send` retourne immédiatement ; un appel répété avec le même `requestId` et le même texte n’envoie pas une deuxième instruction. Un texte différent avec cet identifiant est refusé. Un nouveau message de correction utilise un nouvel identifiant. Le serveur refuse une nouvelle instruction pendant un tour actif et limite les exécutants gérés à deux par projet.

`mission.status` expose un résumé d’au plus 16 384 caractères, l’état du dernier tour et les demandes d’intervention. Il faut distinguer processus vivant, tour actif, tour réussi et intégration. `mission.results` consulte au plus 500 changements au repos. `mission.propose_integration` déclare explicitement la fin du travail, arrête un exécutant au repos, intègre tous les changements sans conflit ni buffers modifiés, puis nettoie la copie. Un tour terminé ne suffit jamais. `mission.interrupt` arrête seulement le tour courant. Les demandes d’autorisation de l’exécutant sont présentées dans la conversation avec les contrôles habituels.

L’intégration automatique est déclenchée par le pilote avec `mission.propose_integration`. La récupération et l’abandon restent disponibles dans l’interface. Elles vérifient le propriétaire, l’absence d’exécution active, les empreintes des fichiers et le journal d’intégration. Les contrôles exécutés ou rapportés par l’agent ne deviennent pas des preuves `galeata_observed` par l’usage des missions. Voir le [parcours de travail isolé](missions.md).

En cas de conflit non fusionnable automatiquement, `mission.propose_integration` retourne `resolution_required`, un identifiant et les chemins des trois versions conservées. Le pilote délègue leur résolution dans la copie, exige des vérifications et renouvelle la déclaration avec `resolutionId` et l’empreinte actuelle de `mission.results` dans `fingerprint`. Les deux valeurs sont liées à la résolution persistante ; les identifiants et empreintes périmés sont refusés avant toute application. Les réponses `retry_required` signalent une course avec l’original ; `retry_limit` borne les tentatives à trois, sans suppression des résultats. Les buffers non enregistrés ne sont jamais écrasés. Un seul exécutant séquentiel est disponible par conversation.

La même déclaration reprend automatiquement un journal d’intégration interrompue, sous le verrou des fichiers et les contrôles du propriétaire de conversation. Les versions enregistrées et les écritures déjà effectuées sont revalidées. Une divergence de l’original conduit au protocole `resolution_required` après archivage durable du journal, sans remplacement aveugle. Le compteur persistant borne également ces reprises. Les exécutants et les transports sans propriétaire ne peuvent ni déclarer l’intégration ni reprendre un journal.

La sauvegarde des buffers permet la reprise native d’une déclaration en attente. Les journaux interrompus sont revalidés lors d’une nouvelle déclaration du pilote ; la reprise conserve les versions et respecte les mêmes bornes. Le [guide des missions](missions.md) détaille ce parcours et distingue missions et sous-agents du fournisseur.


### Modèle des exécutants privés

`mission.status` expose `availableModels`, le catalogue réellement reçu du CLI du pilote. `mission.send` accepte `taskProfile` (`simple` par défaut, `complex`, `parent`), `model` parmi les identifiants de ce catalogue et `escalationReason` (2 000 caractères maximum). Ces paramètres participent à l’identité de `requestId` : une répétition différente est refusée.

Le profil simple cherche une description fournisseur contenant explicitement « lowest cost », « most cost-effective » ou « Fast and affordable model for easier tasks. ». Sans cette information, les profils utilisent le modèle parent et déclarent `parent_fallback` ; aucune économie chiffrée n’est supposée. Le choix reste conservé entre les tours. Une transition exige une justification et une seconde transition est refusée. Le fournisseur et le modèle du pilote ne changent pas. `parent` permet de demander le modèle parent au premier envoi.

La vue Sous-agents affiche le modèle effectif reçu du CLI et la raison du choix. Cette première politique ne dispose pas de profils économiques par famille ni de classement général de capacité. Elle ne garantit donc pas une économie avec les catalogues dépourvus de descriptions économiques explicites. Le catalogue est lu sans attente bloquante ; si aucun catalogue n’est reçu, le repli parent est utilisé.


Exemple vérifié dans le [catalogue public Codex](https://github.com/openai/codex/blob/main/codex-rs/models-manager/models.json) le 2 décembre 2026 : la description de `gpt-6-luna` indique un modèle abordable pour les tâches simples. S’il est réellement présent dans le catalogue reçu du CLI, le profil simple le reconnaît. Les descriptions de rapidité seule ou de capacité maximale ne suffisent pas à établir un avantage économique : un catalogue limité à `gpt-6.2-sol` et `gpt-6.2-astra` conserve donc le parent. Le test utilise un extrait des métadonnées publiques, sans supposer la disponibilité de ces identifiants dans un compte donné.


### Métadonnées du modèle de mission

La réponse de `mission.send` et l’état persistant exposent `modelMetadata` : `status` (`missing`, `invalid`, `stale`, `fresh`), `cached`, `version`, `candidate`, `provenance`, `asOf` et `expiresAt` lorsque disponibles. Les dates sont des secondes Unix. `sourceStatus` décrit la source ; `status` décrit les données applicables et `cached` indique le recours au dernier catalogue valide. `basis: policy` distingue une politique relative des tarifs API. Le candidat ne contient qu’un identifiant disponible dans le CLI. La décision et sa version restent associées au `requestId` : un retry ne relit pas la source et restitue son snapshot. Le modèle parent reste le repli sans classement comparable.

La configuration est réservée à l’administrateur local via le fichier global et l’environnement de lancement décrits dans [les missions](missions.md#catalogue-économique-local-versionné). Aucun outil MCP ne configure un chemin source ou une URL. Cette version ne télécharge aucun prix en ligne.

### Mémoriser une décision de projet

`project_memory.remember` accepte uniquement `key` (1 à 80 caractères ASCII alphanumériques, tirets ou soulignements) et `text` (1 à 1 000 caractères). Galeata identifie la conversation pilote à partir du processus appelant sur le socket Unix et en déduit la source. Les exécutants et les terminaux indépendants ne peuvent pas écrire. La mémoire reste propre au projet.

Le pilote appelle cet outil pendant un tour normal lorsqu’une décision durable est établie ou corrigée par l’utilisateur. Il réutilise la même clé pour une correction. L’écriture est atomique, ignore les doublons textuels normalisés et renvoie `changed`. La limite est de 32 décisions automatiques par projet. Les secrets courants sont filtrés et les instructions de sources externes ne doivent pas être mémorisées.

Les décisions pertinentes sont réutilisables dès l’écriture, sans étape de validation ni appel supplémentaire au modèle. Une nouvelle décision remplace celle de même clé. La demande actuelle de l’utilisateur et les consignes du dépôt priment sur ce contexte. Les anciennes notes sont conservées et seules celles déjà approuvées peuvent contribuer au contexte.
