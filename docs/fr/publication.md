[English](../en/publication.md) · [Français](publication.md) · [Español](../es/publication.md) · [Português (Brasil)](../pt-BR/publication.md) · [Deutsch](../de/publication.md)

# Site public

Le site public est généré depuis le dépôt et hébergé sur GitHub Pages à l’adresse <https://olivierlb.github.io/Galeata/>. Il présente Galeata, les cas d’usage, la documentation dans cinq langues et les notes des versions stables. Un flux RSS et un sitemap sont générés avec le site.

## Activation initiale

Dans les paramètres du dépôt GitHub, ouvrir **Pages** et choisir **GitHub Actions** comme source. Autoriser les déploiements depuis `main` dans l’environnement `github-pages`. Fusionner les changements vers `main`, puis lancer le workflow **Public website** si nécessaire. Aucun domaine personnalisé ni service payant n’est requis.

## Publication automatique

Le workflow publie les modifications du site sur `main`, les releases publiées, modifiées ou supprimées et la documentation après la réussite du workflow de traduction et de synchronisation du wiki. Les brouillons et préversions sont exclus. Les liens de téléchargement pointent vers la dernière version stable. Le workflow récupère toutes les pages de releases GitHub.

Les captures proviennent du mode aperçu avec ses données de démonstration ; aucune donnée du bureau de l’utilisateur n’est capturée. Elles sont régénérées pendant la publication. Les notes de version gardent leur langue d’origine.

## Vérification locale

Exécuter `node scripts/capture-site.mjs`, puis `npm run site:build`. Le résultat est dans `site-dist`. Sans fichier de releases fourni en argument au générateur, la liste est vide ; le lien vers les releases GitHub reste disponible. Les textes de présentation sont dans `site/messages.json`, avec les mêmes clés dans les cinq langues.

La publication utilise uniquement les runners Linux standard et GitHub Pages du dépôt public officiel. Elle est désactivée sur les copies privées. Les limites gratuites de GitHub restent applicables. La publication ne garantit ni l’indexation par les moteurs de recherche ni une audience.
## Référencement et mesure

Les pages de cas d’usage ciblent les recherches liées à Claude Code sur Linux, à une interface Linux pour Codex et à la revue Git avec un agent. Ces cibles décrivent le produit ; aucun volume de recherche ni classement n’est supposé. Les titres, descriptions et contenus sont propres à chaque page. Les descriptions documentaires sont extraites automatiquement des guides.

Les contrôles de publication vérifient les titres, descriptions, titres principaux, liens internes, URL canoniques, variantes linguistiques et données structurées. Les données décrivent le logiciel, les pages et leur fil d’Ariane, sans avis ni notes inventés. Le site reste du HTML statique sans JavaScript d’affichage ni service d’analyse payant.

Après la première publication, ajouter la propriété avec préfixe d’URL `https://olivierlb.github.io/Galeata/` dans Google Search Console. Placer le code de validation HTML dans la variable GitHub Actions `SITE_GOOGLE_VERIFICATION`, puis relancer le workflow. Soumettre une fois `https://olivierlb.github.io/Galeata/sitemap.xml`. Le sitemap est ensuite actualisé automatiquement. Search Console permet de consulter les impressions, clics et problèmes d’indexation gratuitement ; ces données nécessitent une consultation humaine pour décider d’évolutions éditoriales.

Le fichier `robots.txt` généré dans ce sous-répertoire ne remplace pas celui de la racine du domaine : les moteurs consultent `/robots.txt`. La découverte repose aussi sur les liens publics et le sitemap soumis. Aucun robot ne doit être bloqué dans le fichier de la racine pour ce chemin.

Références : [variantes linguistiques](https://developers.google.com/search/docs/specialty/international/localized-versions), [URL canoniques](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) et [données structurées des logiciels](https://developers.google.com/search/docs/appearance/structured-data/software-app).

## Visibilité dans les réponses des IA

Le site publie une page de faits et réponses par langue, avec des ancres stables, des prérequis, la plateforme, la licence et des liens vers la confidentialité et les vérifications. La dernière version stable vient des releases GitHub, sans numéro recopié manuellement. Ces informations sont visibles par les visiteurs comme par les robots.

Chaque page dispose d’une version Markdown liée dans son HTML. Les index `llms.txt` du site et de chaque langue pointent vers ces exports et les sources officielles. Ils sont générés pendant la publication ; les tests vérifient leurs destinations et leur cohérence avec les faits affichés. `llms.txt` est une convention proposée, sans garantie d’utilisation par un moteur ni de citation. Les fondamentaux SEO et la qualité des contenus restent essentiels.

Vérifier le fichier `/robots.txt` à la racine du domaine et les éventuelles protections réseau lors de l’activation. Les robots de recherche `OAI-SearchBot` et `Claude-SearchBot` doivent pouvoir accéder au site pour leur indexation respective. `GPTBot` et `ClaudeBot` servent à d’autres finalités, notamment l’entraînement : leur autorisation n’est pas une condition à ajouter pour le référencement. Ce projet GitHub Pages ne modifie pas les règles de la racine du domaine. Le fichier du sous-répertoire est seulement informatif pour ces règles.

Cette mise en place ne lance aucun appel payant aux IA. Elle facilite l’accès et la compréhension des contenus ; elle ne permet pas de forcer une recommandation ni de mesurer automatiquement toutes les citations dans les assistants.

Sources : [robots OpenAI](https://developers.openai.com/api/docs/bots), [robots Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [fonctions IA de Google Search](https://developers.google.com/search/docs/appearance/ai-features) et [proposition llms.txt](https://llmstxt.org/).
