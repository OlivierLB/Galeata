[English](../en/contributing.md) · [Français](contributing.md) · [Español](../es/contributing.md) · [Português (Brasil)](../pt-BR/contributing.md) · [Deutsch](../de/contributing.md)

# Contribuer à Galeata

Les corrections et améliorations sont les bienvenues dans le projet officiel. Pour un changement important, ouvrez d’abord une issue afin de discuter du besoin.

1. Créez un fork et une branche consacrée à votre changement.
2. Suivez les instructions de [développement](development.md) et les conventions de [CLAUDE.md](../../CLAUDE.md).
3. Vérifiez les changements avec les commandes adaptées décrites dans le [guide de développement](development.md).
4. Ouvrez une pull request vers la prochaine branche `release/X.Y.Z` avec le modèle adapté décrit ci-dessous. Avant le premier tag de version, la cible est `main`. Seule la prochaine branche de préparation du dépôt officiel peut ensuite ouvrir une PR vers `main` ; voir le [processus de publication](development.md#cycle-de-publication).

## Traductions obligatoires

Chaque évolution doit être utilisable en anglais (`en`), français (`fr`), espagnol (`es`), portugais brésilien (`pt-BR`) et allemand (`de`). L’anglais reste la langue par défaut et de secours.

Tout texte ajouté ou modifié doit avoir ses cinq traductions dans le domaine correspondant de `src/i18n/`, avec les mêmes clés et paramètres. Cela comprend les erreurs, les messages persistés, les validations, les infobulles et les libellés d’accessibilité. Le repli anglais sert à la robustesse et ne remplace pas une traduction manquante. Les contenus utilisateur, les noms techniques et les sorties externes restent inchangés.

Vérifiez les libellés allemands longs et les fenêtres étroites : aucun bouton ou champ ne doit déborder, et un changement de langue doit conserver les saisies. Utilisez les variables visuelles existantes.

Pour la documentation, modifiez les sources de `docs/fr/`, puis régénérez les quatre traductions avec `npm run docs:translate`. Incluez les guides générés et leurs caches dans la même contribution. Les instructions de génération sont dans le [guide de traduction](translation.md).

Avant de committer, exécutez `npm run i18n:check`, `npm test` et `npm run docs:check-translations`, ainsi que les contrôles propres au changement. La CI vérifie les catalogues et les traductions documentaires sans télécharger de modèle. Remplissez la checklist multilingue du modèle MR/PR.

## Format des MR/PR

Chaque MR (GitLab) ou PR (GitHub) utilise l'un de ces trois modèles. Le titre suit Conventional Commits, par exemple `feat: add session search` ou `fix: preserve terminal selection` ; la description peut être rédigée en anglais ou en français.

| Type | Quand l'utiliser | GitHub | GitLab |
| --- | --- | --- | --- |
| Standard | Fonctionnalité, amélioration ou changement mixte | [Modèle par défaut](../../.github/pull_request_template.md) | [Default](../../.gitlab/merge_request_templates/Default.md) |
| Correction | Bug avec un comportement attendu à rétablir | [Correction](../../.github/PULL_REQUEST_TEMPLATE/correction.md) | [Correction](../../.gitlab/merge_request_templates/Correction.md) |
| Maintenance | Documentation, dépendances, CI, tests seuls ou refactoring sans changement fonctionnel | [Maintenance](../../.github/PULL_REQUEST_TEMPLATE/maintenance.md) | [Maintenance](../../.gitlab/merge_request_templates/Maintenance.md) |

Sur GitHub, le modèle standard sert de description par défaut ; pour un autre type, copiez le contenu du fichier correspondant. Sur GitLab, sélectionnez le modèle dans la liste des modèles de description. Ces modèles seront proposés par la plateforme une fois intégrés à la branche par défaut.

Les trois modèles gardent les mêmes rubriques, dans le même ordre : `Context`, `Changes`, `Verification`, `Risks and deployment`, `References`. Conservez ces rubriques, remplacez les indications par des faits et retirez les commentaires d'aide. Une phrase par rubrique suffit pour une petite MR. Une rubrique sans application porte « N/A » ou « Sans objet » avec une raison courte.

Dans les vérifications, indiquez les commandes réellement exécutées et leurs résultats, puis les contrôles non exécutés avec leur raison. Ajoutez les observations manuelles utiles, notamment pour une modification visuelle. Pour une correction, décrivez la reproduction et le comportement avant/après. Mentionnez les migrations, compatibilités ou actions de déploiement uniquement lorsqu'elles s'appliquent.

Les agents doivent lire et remplir le modèle même lors d'une création par CLI ou MCP, puis actualiser la description si le périmètre change. Les règles durables sont dans [CLAUDE.md](../../CLAUDE.md#merge-requests-et-pull-requests) et [AGENTS.md](../../AGENTS.md).

## Licence des contributions

En soumettant une contribution destinée à être intégrée à Galeata, vous acceptez de la proposer sous la licence [PolyForm Shield 1.0.0](../../LICENSE). Vous devez disposer des droits nécessaires pour la soumettre. Vous conservez vos droits d’auteur ; aucune cession de propriété n’est demandée.

Signalez les éléments tiers et leurs licences. Ne soumettez pas de code confidentiel, de secrets ou de contenu dont la licence serait incompatible.

## Utilisation et forks

L’usage personnel et professionnel ainsi que les modifications sont permis sous les conditions de la licence. Les forks permettant de préparer une contribution sont les bienvenus. La licence ne contraint pas à contribuer ; elle restreint la fourniture de produits concurrents, même gratuits, selon son texte officiel et ses exceptions. Elle ne constitue pas un blocage technique des copies ni une interdiction générale des forks GitHub.
