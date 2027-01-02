[English](../en/translation.md) · [Français](translation.md) · [Español](../es/translation.md) · [Português (Brasil)](../pt-BR/translation.md) · [Deutsch](../de/translation.md)

# Traduction de la documentation

Le français dans `docs/fr/` est la source éditable. Les pages de `docs/en/` sont générées automatiquement avec Argos Translate. Les versions espagnole (`docs/es/`), portugaise du Brésil (`docs/pt-BR/`) et allemande (`docs/de/`) sont ensuite générées depuis l’anglais. Toutes sont publiées dans le wiki. Le README et le wiki présentent l’anglais en priorité, avec un lien vers le français. La langue de la documentation est indépendante du réglage de l’application.

## Langue de l’application

L’interface démarre en anglais. Dans les préférences générales, la section Langue permet de choisir English, Français, Español, Português (Brasil) ou Deutsch pour tous les projets du poste, puis une exception pour chaque domaine. Par exemple : français global, Git en anglais. Un domaine suit la langue globale tant qu’aucune exception n’est définie. Changer la langue globale conserve les exceptions ; deux boutons permettent de supprimer les exceptions ou de tout rétablir en anglais.

Les changements s’appliquent immédiatement et se synchronisent entre les fenêtres. Les fichiers ouverts, brouillons, conversations et saisies des dialogues sont conservés. Les menus internes de Monaco restent anglais. Les contenus utilisateur, les réponses des agents, les sorties de commandes et les diagnostics externes ne sont pas traduits. Les anciens événements enregistrés restent lisibles dans leur langue d’origine.

Les catalogues de l’interface sont maintenus dans `src/i18n/en/`, `src/i18n/fr/`, `src/i18n/es/`, `src/i18n/pt-BR/` et `src/i18n/de/`, séparés en dix domaines : général, préférences, fichiers, éditeur, Git, agents, plans, contrôles, pages et intégrations. L’anglais définit les clés typées ; le français utilise les mêmes clés et paramètres. Utiliser des phrases complètes, des paramètres pour les données variables et les formateurs de langue pour les dates, nombres et pluriels. Les composants communs suivent le domaine appelant.

Pour un message conservé dans un état ou un événement, enregistrer une référence de traduction et un texte anglais de secours, puis traduire au rendu. Les erreurs natives utilisent un code stable et des paramètres dans `src/i18n/errors.json` ; les réponses MCP conservent une enveloppe texte en anglais. Les anciennes chaînes et les textes utilisateur ne sont jamais utilisés comme clés de traduction. Les préférences sont stockées dans `galeata:i18n`, avec une version, la langue globale et les exceptions. Une sauvegarde impossible est signalée ; le choix reste actif dans la fenêtre.

Vérifier les clés, paramètres et textes JSX avec `npm run i18n:check`, puis les tests unitaires et les parcours navigateur. Le scénario `tests/ui/language.spec.ts` couvre l’anglais par défaut, les langues mixtes, la persistance, la synchronisation et la conservation du contenu éditeur. Les scénarios historiques utilisent explicitement une configuration française.

## Fonctionnement automatique

Sur `main`, chaque modification des sources françaises, du glossaire ou du générateur lance le workflow `Documentation and wiki`. Un lancement manuel est aussi possible depuis `main`. Le workflow traduit uniquement les fragments absents du cache, contrôle les documents, enregistre l’anglais et son cache dans le dépôt, puis publie le wiki dans la même exécution. Aucun second workflow déclenché par le commit du bot n’est nécessaire.

Ce fonctionnement utilise les runners Linux standards gratuits pour les dépôts publics. Il ne nécessite ni clé d’API de traduction, ni abonnement, ni ordinateur personnel allumé. Le jeton temporaire GitHub Actions existant sert uniquement à enregistrer les fichiers et publier le wiki. Une règle de protection de `main` interdisant les commits du bot peut bloquer cette écriture : l’échec sera visible dans Actions, sans publier une version partiellement traduite.

Les modèles français–anglais 1.9, anglais–espagnol 1.0, anglais–portugais 1.9 et anglais–allemand 1.3 sont téléchargés depuis Argos, puis vérifiés par SHA-256 avant installation dans un cache isolé. Le portugais automatique fait l’objet d’une adaptation aux termes brésiliens dans les catalogues de l’interface. Les dépendances sont épinglées dans `scripts/requirements-docs.txt`. Le modèle utilise le CPU. Les textes ne sont pas envoyés à une API distante ; seul le téléchargement initial des dépendances et du modèle nécessite le réseau.

## Modifier ou ajouter une page

1. Modifier la page dans `docs/fr/`. Pour une nouvelle page, choisir un nom technique stable et ajouter les liens dans le sommaire.
2. Commencer chaque page par la navigation de langue, en remplaçant le nom du fichier :

```md
[English](../en/example.md) · [Français](example.md) · [Español](../es/example.md) · [Português (Brasil)](../pt-BR/example.md) · [Deutsch](../de/example.md)
```

3. Conserver les commandes, chemins, identifiants et noms exacts des boutons entre accents graves. Les textes entre guillemets français sont également préservés.
4. Vérifier les sources avec `npm run docs:check`. Avant le commit, régénérer les quatre langues avec `npm run docs:translate` et inclure les guides et leurs caches. La CI des pull requests vérifie toutes les traductions avec `npm run docs:check-translations`, sans télécharger de modèle ; une traduction périmée bloque la contribution. Le workflow de publication vérifie à nouveau la génération après intégration.

Pour corriger un terme traduit, modifier le glossaire dans `docs/translation.json`, puis régénérer. Pour corriger une phrase, ajouter le fragment source exact et sa traduction dans `docs/reviewed-translations.json` sous la langue cible. Une correction relue prévaut sur la traduction automatique. Si le texte source change, la correction ne s’applique plus. Ne pas modifier directement les guides générés ni les caches.

## Générer et vérifier en local

Avec Python 3.11 et curl, créer un environnement dédié :

```sh
python3.11 -m venv .venv-docs
. .venv-docs/bin/activate
python -m pip install --no-deps -r scripts/requirements-docs.txt
npm run docs:translate
npm run docs:check
npm run docs:check-translations
python -m unittest discover -s tests -p 'test_translate_docs.py' -v
```

`scripts/requirements-docs.txt` fige toutes les dépendances, y compris les dépendances indirectes. L’option `--no-deps` installe exactement ces versions. Elle est nécessaire, car `argostranslate` 1.11.0 impose `stanza` 1.10.1, qui est vulnérable (CVE-2026-54499). Voir [Dependabot](dependabot.md#écarts-de-dépendances-imposés).

La première génération installe un modèle d’environ 67 Mo. Son cache est dans `~/.cache/galeata-docs`, modifiable avec `GALEATA_DOCS_CACHE`. L’environnement Python et les modèles restent hors des fichiers suivis. Le cache des fragments traduits est suivi pour éviter de retraduire le texte inchangé entre deux machines ou exécutions. Supprimer une source retire sa traduction à la prochaine génération.

`docs:check-translations` fonctionne sans Argos ni réseau quand les traductions sont à jour. Il compare les documents et le cache attendus à partir des sources ; une modification manuelle de l’anglais est détectée.

## Contrôles et limites

Le générateur protège les blocs de code, le code en ligne, les destinations des liens, les images et les balises HTML. Les contrôles vérifient les fichiers ciblés, les ancres locales et la correspondance des pages. Les pages anglaises conservent des ancres françaises explicites pour les liens entre guides. Le wiki reçoit deux ensembles de pages distincts, une navigation par langue et des renvois depuis les anciennes pages françaises. Les pages manuelles du wiki sont conservées.

La traduction automatique ne garantit pas la fidélité du sens. Relire en particulier les consignes de sécurité et les résumés de licence avant de s’y fier ; le texte officiel de [LICENSE](../../LICENSE) fait foi. Les fragments séparés par des éléments techniques peuvent manquer de contexte. Les images et leur texte éventuel ne sont pas traduits.

## Attribution du modèle

Argos Translate est un logiciel sous licence MIT. Le modèle français–anglais empaqueté est dérivé du modèle OPUS-MT sous licence CC BY 4.0 : Jörg Tiedemann et Santhosh Thottingal, « OPUS-MT — Building open translation services for the World », EAMT 2020. Les traductions sont générées à partir des sources françaises de Galeata ; le modèle est utilisé sans modification.

Sources : [Argos Translate](https://github.com/argosopentech/argos-translate), [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT), [licence CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [facturation GitHub Actions](https://docs.github.com/en/actions/concepts/billing-and-usage).
