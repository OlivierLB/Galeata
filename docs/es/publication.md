[English](../en/publication.md) · [Français](../fr/publication.md) · [Español](publication.md) · [Português (Brasil)](../pt-BR/publication.md) · [Deutsch](../de/publication.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="site-public"></a>

# Sitio web público

El sitio público se genera desde repository y hospedados GitHub Páginas en Address <https://olivierlb.github.io/Galeata/>. Presenta Galeata, utilizar casos, documentación en cinco idiomas y notas de versiones estables. Un feed RSS y un mapa de sitio se generan con el sitio.

<a id="activation-initiale"></a>

## Activación inicial

En los parámetros repository GitHub, abierto **Páginas** y elegir **GitHub Acciones** como fuente. Permitir despliegues desde entonces `main` Medio ambiente `github-pages`. Combinar cambios `main`, luego ejecutar el flujo de trabajo **Sitio web público** Si es necesario. No se requiere ningún dominio personalizado o servicio pagado.

<a id="publication-automatique"></a>

## Publicación automática

Workflow publica cambios en el sitio `main`, versiones publicadas, modificadas o eliminadas y documentación después de éxito wiki traducción y sincronización flujo de trabajo. Quedan excluidos los proyectos y preversiones. Descargar enlaces punto a la última versión estable. Workflow recupera todas las páginas de lanzamiento GitHub.

Las capturas provienen del modo de vista previa con sus datos de demostración; no se capturan datos de oficina del usuario. Se regeneran durante la publicación. Las notas de versión mantienen su idioma original.

<a id="vérification-locale"></a>

## Verificación local

Corre `node scripts/capture-site.mjs`entonces `npm run site:build`. El resultado está en `site-dist`. Sin el archivo de liberación proporcionado como un argumento al generador, la lista está vacía; el enlace a las liberaciones GitHub permanecen disponibles. Textos de presentación `site/messages.json`, con las mismas llaves en los cinco idiomas.

La publicación utiliza solamente corredores estándar de Linux y GitHub Páginas repository Público oficial. Está desactivado en copias privadas. Libres límites GitHub seguir siendo aplicable. La publicación no garantiza la indexación por los motores de búsqueda o por un público.
<a id="référencement-et-mesure"></a>

## Referencia y medición

Las páginas de casos usuales buscan objetivos relacionados con Claude Code en Linux, en una interfaz Linux para Codex y la revista Git con un agente. Estos objetivos describen el producto; No se asume ningún volumen de investigación o clasificación. Los títulos, descripciones y contenidos son específicos para cada página. Las descripciones documentales se extraen automáticamente de guías.

Controles de publicación verifican títulos, descripciones, títulos principales, enlaces internos, URL canónicas, variantes de lenguaje y datos estructurados. Los datos describen el software, las páginas y su hilo Ariane, sin avisos o notas inventadas. El sitio sigue siendo HTML estático sin JavaScript d) servicio de visualización o análisis de pagos.

Después de la primera publicación, agregue la propiedad con prefijo de URL `https://olivierlb.github.io/Galeata/` en Google Search Console. Codigo de validación HTML en variable GitHub Acciones `SITE_GOOGLE_VERIFICATION`luego reiniciar el flujo de trabajo. Presentar una vez `https://olivierlb.github.io/Galeata/sitemap.xml`. El mapa se actualiza automáticamente. Search Console le permite ver impresiones, clics y problemas de indexación gratis; Estos datos requieren consultas humanas para decidir sobre la evolución editorial.

Archivo `robots.txt` generado en este subdirectorio no reemplaza el de la raíz de dominio: los motores consultan `/robots.txt`. El descubrimiento también se basa en enlaces públicos y el mapa de sitio presentado. Ningún robot debe ser bloqueado en el archivo raíz para esta ruta.

Referencias: [variantes del idioma](https://developers.google.com/search/docs/specialty/international/localized-versions), [URL de canon](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) y [datos de software estructurados](https://developers.google.com/search/docs/appearance/structured-data/software-app).

<a id="visibilité-dans-les-réponses-des-ia"></a>

## Visibilidad en las respuestas AI

El sitio publica una página de hechos y respuestas por idioma, con anclas estables, requisitos, plataforma, licencia y enlaces a privacidad y verificación. La última versión estable viene de versiones GitHubSin número copiado manualmente. Esta información es visible tanto para visitantes como para robots.

Cada página tiene una versión de Markdown vinculada en su HTML. Índices `llms.txt` el sitio y cada idioma apuntan a estas exportaciones y fuentes oficiales. Se generan durante la publicación; las pruebas verifican sus destinos y consistencia con los hechos mostrados. `llms.txt` es una convención propuesta, sin garantía de uso por un motor o citación. Los fundamentos de SEO y la calidad del contenido siguen siendo esenciales.

Check File `/robots.txt` en la raíz del dominio y las posibles protecciones de red durante la activación. Robots de investigación `OAI-SearchBot` y `Claude-SearchBot` debe ser capaz de acceder al sitio para su respectiva indexación. `GPTBot` y `ClaudeBot` se utilizan para otros fines, como la capacitación: su autorización no es una condición que se añadirá para la referencia. Este proyecto GitHub Las páginas no cambian las reglas de la raíz de dominio. El archivo subdirectorio es sólo informativo para estas reglas.

Esta introducción no hace ninguna llamada pagando AI. Facilita el acceso y la comprensión del contenido; No obliga una recomendación ni mide automáticamente todas las citas en asistentes.

Fuentes: [Robots OpenAI](https://developers.openai.com/api/docs/bots), [robots antrópicos](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [funciones AI Google Search](https://developers.google.com/search/docs/appearance/ai-features) y [propuesta](https://llmstxt.org/).
