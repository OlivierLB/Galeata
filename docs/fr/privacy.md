[English](../en/privacy.md) · [Français](privacy.md) · [Español](../es/privacy.md) · [Português (Brasil)](../pt-BR/privacy.md) · [Deutsch](../de/privacy.md)

# Politique de confidentialité

Cette page décrit les traitements présents dans le code de Galeata 0.1.0 au 1er décembre 2026. Galeata est une application Linux locale maintenue dans le dépôt [OlivierLB/Galeata](https://github.com/OlivierLB/Galeata). Elle ne demande pas de compte Galeata. Ses fonctions peuvent lancer des programmes et contacter les services décrits ci-dessous.

## Données conservées sur votre machine

Les plans, événements d’activité, passations, préférences et résultats de contrôles sont conservés dans SQLite, dans le répertoire applicatif Tauri : normalement `$XDG_DATA_HOME/dev.olivierlb.galeata`, ou `~/.local/share/dev.olivierlb.galeata`. Les métadonnées peuvent contenir des chemins de projets et les textes que vous ou vos agents avez déclarés. Elles ne sont pas synchronisées vers un compte Galeata.

Les anciens éléments des conversations sont également archivés dans cette base pour limiter la RAM. Ce cache peut contenir messages, images, entrées et sorties d’outils, diffs et décisions. Il est isolé par projet et conversation. Fermer explicitement une conversation retire son cache après les écritures en cours ; les caches laissés par un arrêt de l’application restent conservés sans expiration automatique. Ils ne sont pas exposés par les outils MCP internes ni transmis dans les diagnostics.

Le panneau Ressources lit les noms courts, identifiants, compteurs CPU, mémoire résidente et compteurs GPU disponibles des processus Galeata et de ses descendants dans Linux. Il ne lit pas leurs arguments de commande. Les mesures et le graphique restent en mémoire, avec au plus trente échantillons, et ne sont pas envoyés à un service externe. Le mode de rendu choisi est enregistré dans le répertoire applicatif.

L’éditeur lit et écrit les fichiers dans les projets que vous ouvrez. Les sessions Codex et Claude Code sont lues depuis leurs répertoires locaux pour permettre leur découverte et leur reprise ; leurs fichiers et leur conservation restent gérés par ces outils. Les configurations d’outils et serveurs de langage sélectionnées par l’utilisateur peuvent aussi être lues ou modifiées localement.

Les jetons des connexions GitHub et GitLab intégrées sont conservés dans le coffre Linux Secret Service, sous le service `dev.olivierlb.galeata`, avec une entrée associée au projet. Ils ne sont pas enregistrés dans SQLite. La fonction de déconnexion supprime cette entrée. Git utilise séparément vos mécanismes d’authentification Git existants.

Les [missions](missions.md) conservent aussi une copie privée, des instructions, des résumés et les métadonnées de reprise. Les journaux d’intégration et de résolution peuvent conserver les versions nécessaires à la récupération. Après intégration complète, la copie est nettoyée et un reçu reste conservé ; fermer une conversation ne supprime pas automatiquement sa copie. Le filtre de fichiers sensibles de la copie ne détecte pas tous les secrets.

## Services que vous utilisez depuis Galeata

| Fonction | Données susceptibles de quitter la machine | Destinataire |
| --- | --- | --- |
| Codex ou Claude Code | Messages, références aux fichiers, contexte et opérations transmis par la CLI selon sa configuration et ses autorisations | Fournisseur et outils configurés dans cette CLI |
| Connexion GitHub ou GitLab | Jeton d’API, identifiant du dépôt et requêtes de consultation | Origine HTTPS configurée pour cette connexion |
| Fetch, pull ou push Git | Références et objets Git nécessaires à l’opération | Remotes configurés dans votre dépôt |
| Terminal, contrôles, serveurs de langage et autres programmes lancés | Données auxquelles ces programmes accèdent, selon leur fonctionnement | Services utilisés par ces programmes |
| Rapports de plantage, si un relais est intégré à la compilation | Rapport technique filtré décrit ci-dessous | Relais de plantages et GitHub |

Les politiques des fournisseurs s’appliquent à leurs services. Le confinement du MCP interne n’est pas un bac à sable pour les programmes, CLI ou autres serveurs MCP que vous lancez.

## MCP interne

La passerelle `galeata-mcp` utilise stdin/stdout puis un socket Unix local. Elle n’expose pas de service HTTP public. Les outils peuvent lire des instructions, résultats de recherche et diffs du projet, ou enregistrer les déclarations du plan et des agents. Leurs réponses deviennent accessibles au client MCP et à son fournisseur selon la configuration de ce client. Le serveur ne consulte pas le coffre de jetons à travers ces outils. Le partage du contexte éditeur, désactivé par défaut et activable par projet dans les préférences, peut aussi transmettre la sélection et les buffers non enregistrés au client MCP. Ces instantanés sont conservés en mémoire, expirent après 30 secondes et sont effacés à la désactivation. Une autorisation séparée permet les requêtes sémantiques : les serveurs de langage configurés peuvent être démarrés et recevoir le contenu sur disque ou les buffers partagés complets. Leurs propres traitements et accès réseau restent applicables.

Le répertoire applicatif est de mode `0700` et le socket de mode `0600`. Ces permissions protègent l’accès entre utilisateurs Linux ; elles ne bloquent pas un autre processus exécuté sous votre propre compte. Voir le [contrat MCP](mcp.md).

## Diagnostics locaux et rapports de plantage

Les journaux techniques locaux contiennent des noms d’opérations autorisés, dates, durées, résultats et codes d’erreur génériques. Les arguments, contenus de fichiers et messages d’erreur bruts ne sont pas recopiés dans ces journaux. Chaque journal est borné à environ 512 Kio et le nettoyage de démarrage conserve au plus huit journaux précédents.

Les instantanés de plantage contiennent un identifiant aléatoire par rapport, la version et le commit de compilation, Linux et son architecture, la version numérique du noyau, le type d’affichage, des dates, la durée de session, la mémoire utilisée et au plus 32 événements techniques. Selon la panne, ils peuvent inclure une catégorie de panique, des chemins source relatifs au dépôt Galeata, lignes et symboles Galeata, un signal fatal ou des identifiants de bibliothèques natives. La récupération peut lire une portion bornée du journal système du processus ; seuls les identifiants techniques retenus sont intégrés au rapport.

Les conversations, contenus des projets, jetons, arguments de commandes, noms d’utilisateur, noms de machine, chemins absolus et messages bruts de panique sont exclus de ces rapports. Les données reçues par le relais sont à nouveau validées et filtrées. Le détail du schéma et de ses limites est décrit dans le [guide du relais](crash-relay.md).

**L’envoi est automatique lorsqu’une adresse HTTPS de relais a été intégrée au binaire à la compilation.** Les rapports en attente sont réessayés au lancement suivant ; les plantages WebKit peuvent être transmis aussitôt. La version actuelle ne propose pas de préférence pour désactiver cet envoi. Une compilation sans `GALEATA_CRASH_ENDPOINT` conserve les rapports localement. Les arrêts demandés identifiés comme tels restent locaux.

Le relais Cloudflare reçoit nécessairement l’adresse IP de la connexion pour traiter et limiter les requêtes. Le code applicatif du relais ne l’ajoute pas aux rapports et ne la conserve pas dans son stockage ; cela ne décrit pas les traitements propres à l’infrastructure Cloudflare. Le rapport technique sert à créer ou mettre à jour une **issue publique** sur le dépôt GitHub du projet. Le jeton GitHub utilisé pour cela reste côté relais, jamais dans l’application distribuée.

## Conservation et suppression

Les plans, préférences et événements SQLite n’ont pas de durée d’expiration automatique. Les réservations coopératives de fichiers ajoutent des chemins et identifiants de session dans SQLite, avec une expiration de 30 à 3 600 secondes ; les lignes expirées sont nettoyées lors des prochaines mutations. Les réservations actives sont visibles par les autres agents du même projet pour éviter les collisions. Fermez Galeata et sauvegardez ce que vous souhaitez conserver avant de supprimer son répertoire applicatif. Cette suppression ne retire ni les fichiers de vos projets, ni les sessions des CLI, ni les entrées du coffre système : déconnectez les services avant de supprimer les données locales.

La récupération borne les rapports en attente à 16 rapports de 32 Kio au maximum et conserve jusqu’à huit rapports d’arrêt demandé. Un rapport transmis avec succès est retiré de la file locale. Le relais Cloudflare ne conserve pas les rapports complets dans son Durable Object ; il conserve les signatures et numéros d’issues sans expiration automatique, dans une limite de 10 000 signatures, ainsi que des identifiants de déduplication et compteurs. Les identifiants de rapports du schéma 2 sont dédupliqués pendant 30 jours. Les détails et le comportement de l’ancien relais Node diffèrent : voir le [guide du relais](crash-relay.md).

Les issues GitHub ne sont pas supprimées automatiquement. Pour demander le retrait d’un rapport publié, contactez le mainteneur depuis le [dépôt Galeata](https://github.com/OlivierLB/Galeata), en indiquant le numéro de l’issue ou l’identifiant du rapport et sans ajouter de données sensibles. Le retrait d’une issue ne garantit pas celui des copies déjà faites par des tiers. Les fichiers de session et les données des services externes doivent être gérés auprès de ces outils ou fournisseurs.

## Contact et modifications

Pour une question sur ces traitements, utilisez les moyens de contact du [dépôt du projet](https://github.com/OlivierLB/Galeata). Pour une vulnérabilité ou une fuite de secret, utilisez le [signalement privé de sécurité](https://github.com/OlivierLB/Galeata/security/advisories/new), sans publication dans une issue publique.

Cette page est versionnée avec le code. Une modification des flux de données doit être accompagnée d’une mise à jour de cette description.
