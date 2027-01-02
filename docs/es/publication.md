[English](../en/publication.md) · [Français](../fr/publication.md) · [Español](publication.md) · [Português (Brasil)](../pt-BR/publication.md) · [Deutsch](../de/publication.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="site-public"></a>

# Sitio web público

El sitio web público se genera a partir del repositorio y hospedados GitHub Pages en <https://olivierlb.github.io/Galeata/>. Presenta Galeata, casos de uso, documentación en cinco idiomas y notas de versiones estables. El sitio incluye un feed RSS y un sitemap generados.

<a id="activation-initiale"></a>

## Activación inicial

En los ajustes del repositorio GitHub, abierto **Páginas** y elegir **GitHub Acciones** como fuente. Permite los despliegues desde `main` en el entorno `github-pages`. Combinar cambios `main`, luego ejecutar el flujo de trabajo **Sitio web público** si es necesario. No se requiere un dominio personalizado ni un servicio de pago.

<a id="publication-automatique"></a>

## Publicación automática

El flujo de trabajo publica los cambios del sitio en `main`, las versiones publicadas, modificadas o eliminadas y la documentación después de que se complete correctamente el proceso de traducción y sincronización del wiki. Se excluyen los borradores y las versiones preliminares. Los enlaces de descarga apuntan a la última versión estable. El flujo obtiene todas las páginas de versiones de GitHub.

Las capturas proceden del modo de vista previa con datos de demostración; no se capturan datos del escritorio del usuario. Se regeneran durante la publicación. Las notas de versión conservan su idioma original.

<a id="vérification-locale"></a>

## Verificación local

Corre `node scripts/capture-site.mjs`, luego `npm run site:build`. El resultado está en `site-dist`. Sin un archivo de versiones suministrado al generador, la lista está vacía; el enlace a las versiones de GitHub sigue disponible. El texto introductorio está en `site/messages.json`, con las mismas llaves en los cinco idiomas.

La publicación utiliza solamente corredores estándar de Linux y GitHub Pages del repositorio oficialmente público. La publicación está desactivada en copias privadas. Los límites del nivel gratuito de GitHub siguen siendo aplicables. La publicación no garantiza la indexación por motores de búsqueda o por audiencia.
<a id="référencement-et-mesure"></a>

## Visibilidad en buscadores y medición

Las páginas de casos de uso se orientan a búsquedas de Claude Code en Linux, una interfaz Linux para Codex y revisión de Git asistida por agentes. Estos objetivos describen el producto; no se presuponen volúmenes de búsqueda ni posiciones en resultados. Los títulos, las descripciones y el contenido son únicos para cada página. Las descripciones de documentación se extraen automáticamente de las guías.

Las comprobaciones de publicación validan títulos, descripciones, encabezados principales, enlaces internos, URL canónicas, variantes de idioma y datos estructurados. Los datos estructurados describen el software, las páginas y las rutas de navegación, sin opiniones ni valoraciones inventadas. El sitio sigue siendo HTML estático, sin JavaScript para el renderizado ni servicio de análisis de pago.

Tras la primera publicación, añade la propiedad de prefijo de URL `https://olivierlb.github.io/Galeata/` en Google Search Console. Introduce el código de verificación HTML en la variable GitHub Acciones `SITE_GOOGLE_VERIFICATION`y vuelve a ejecutar el flujo de trabajo. Envía una sola vez `https://olivierlb.github.io/Galeata/sitemap.xml`. El sitemap se actualiza después automáticamente. Search Console proporciona impresiones, clics e indexación issues sin coste; estos datos deben revisarse manualmente para orientar los cambios de contenido.

Archivo `robots.txt` generado en este subdirectorio no sustituye al archivo de la raíz del dominio: los buscadores utilizan `/robots.txt`. El descubrimiento también depende de los enlaces públicos y del sitemap enviado. El archivo raíz no debe impedir el acceso de los rastreadores a esta ruta.

Referencias: [variantes del idioma](https://developers.google.com/search/docs/specialty/international/localized-versions), [URL canónicas](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) y [Datos estructurados del software](https://developers.google.com/search/docs/appearance/structured-data/software-app).

<a id="visibilité-dans-les-réponses-des-ia"></a>

## Visibilidad en las respuestas de AI

El sitio publica una página de información y respuestas por idioma, con anclas estables, requisitos, plataforma, licencia y enlaces a detalles de privacidad y validación. La última versión estable procede de las publicaciones en GitHub, sin copiar un número de versión manualmente. Esta información es visible tanto para los visitantes como para los rastreadores.

Cada página tiene una versión Markdown enlazada desde su HTML. Los índices `llms.txt` del sitio y de cada idioma enlazan a estas exportaciones y a las fuentes oficiales. Se generan durante la publicación. Las pruebas verifican los destinos y la coherencia con los datos mostrados. `llms.txt` es una convención propuesta, sin garantía de que los buscadores la utilicen o citen el sitio. Los fundamentos de SEO y la calidad del contenido siguen siendo esenciales.

Comprueba el archivo `/robots.txt` en la raíz del dominio y las posibles protecciones de red durante la activación. Los rastreadores de búsqueda `OAI-SearchBot` y `Claude-SearchBot` deben poder acceder al sitio para sus respectivos índices. `GPTBot` y `ClaudeBot` tienen otros fines, incluido el entrenamiento. Permitir su acceso no es necesario para la indexación en buscadores. Este proyecto de GitHub Pages no modifica las reglas de la raíz del dominio. El archivo del subdirectorio es únicamente informativo respecto a esas reglas.

Esta configuración no realiza llamadas de pago a AI. Facilita el acceso y la comprensión del contenido, pero no puede forzar recomendaciones ni medir automáticamente todas las citas de los asistentes.

Fuentes: [Rastreadores de OpenAI](https://developers.openai.com/api/docs/bots), [Rastreadores de Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [funciones AI en la Búsqueda de Google](https://developers.google.com/search/docs/appearance/ai-features) y [propuesta llms.txt](https://llmstxt.org/).
