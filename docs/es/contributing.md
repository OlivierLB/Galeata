[English](../en/contributing.md) · [Français](../fr/contributing.md) · [Español](contributing.md) · [Português (Brasil)](../pt-BR/contributing.md) · [Deutsch](../de/contributing.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="contribuer-à-galeata"></a>

# Contribuir a Galeata

Se acogen con beneplácito las correcciones y mejoras del proyecto oficial. Para un cambio significativo, primero abra un issue para discutir los requisitos.

1. Crear un tenedor y un branch dedicado a su cambio.
2. Sigue las instrucciones de [desarrollo](development.md) y las convenciones de [CLAUDE.md](../../CLAUDE.md).
3. Compruebe los cambios con los comandos apropiados descritos en los [Guía de desarrollo](development.md).
4. Abrir un pull request dirigida a la siguiente branch `release/X.Y.Z` con la plantilla adecuada que se indica más abajo. Antes de la primera etiqueta de versión, usa `main`Sólo el siguiente branch del repositorio del proyecto oficial podrá abrir después una PR dirigida a `main` ; ver [proceso de publicación](development.md#cycle-de-publication).

<a id="traductions-obligatoires"></a>

## Traducciones obligatorias

Todos los cambios deben poder utilizarse en inglés (`en`), francés (`fr`), español (`es`), portugués de Brasil (`pt-BR`) y alemán (`de`). El inglés sigue siendo el idioma predeterminado y de respaldo.

Todos los textos añadidos o modificados deben tener sus cinco traducciones en el ámbito correspondiente de `src/i18n/`, con las mismas claves y parámetros. Esto incluye errores, mensajes persistentes, validaciones, información emergente y etiquetas de accesibilidad. El inglés de respaldo aporta robustez, pero no sustituye las traducciones que falten. El contenido del usuario, los nombres técnicos y las salidas externas se mantienen intactos.

Comprueba las etiquetas largas en alemán y las ventanas estrechas: los botones y campos no deben desbordarse y al cambiar de idioma se debe conservar lo introducido. Utiliza las variables visuales existentes.

Para la documentación, edita los archivos fuente de `docs/fr/`, luego regenerar las cuatro traducciones con `npm run docs:translate`. Incluir las guías generadas y sus caches en la misma contribución. Las instrucciones de generación están en [guía de traducción](translation.md).

Antes de ti commit, corre `npm run i18n:check`, `npm test` y `npm run docs:check-translations`, así como controles de cambio específicos. El CI comprueba los catálogos y las traducciones de la documentación sin descargar ningún modelo. Completa la lista de comprobación multilingüe de la plantilla MR/PR.

<a id="format-des-mrpr"></a>

## Formato de las MR/PR

Cada MR (GitLab) o PR (GitHub) utiliza una de estas tres plantillas. El título sigue la convención Conventional Commits, por ejemplo `feat: add session search` o `fix: preserve terminal selection` ; redacta la descripción en inglés o francés.

| Tipo | Cuándo utilizarlo | GitHub | GitLab |
| --- | --- | --- | --- |
| Estándar | Funcionalidad, mejora o cambio mixto | [Plantilla predeterminada](../../.github/pull_request_template.md) | [Default](../../.gitlab/merge_request_templates/Default.md) |
| Corrección | Error cuyo comportamiento esperado debe restablecerse | [Corrección](../../.github/PULL_REQUEST_TEMPLATE/correction.md) | [Corrección](../../.gitlab/merge_request_templates/Correction.md) |
| Mantenimiento | Documentación, dependencias, CI, pruebas aisladas o refactorización sin cambios funcionales | [Mantenimiento](../../.github/PULL_REQUEST_TEMPLATE/maintenance.md) | [Mantenimiento](../../.gitlab/merge_request_templates/Maintenance.md) |

En GitHub, la plantilla estándar es la descripción predeterminada. Para otro tipo, copia el archivo correspondiente. En GitLab, selecciona la plantilla de la lista de plantillas de descripción. Las plataformas ofrecerán estas plantillas cuando se integren en la rama predeterminada.

Los tres modelos mantienen los mismos títulos en el mismo orden: `Context`, `Changes`, `Verification`, `Risks and deployment`, `References`. Conserva estos encabezados, sustituye las instrucciones por hechos y elimina los comentarios de ayuda. Basta una frase por sección para una MR pequeña. Marca cualquier sección no aplicable como « N/A » o « Sans objet » con una razón corta.

En las comprobaciones, enumera los comandos realmente ejecutados y sus resultados, y después las comprobaciones no ejecutadas y su motivo. Incluye observaciones manuales útiles, en particular para cambios visuales. Para correcciones, describe los pasos de reproducción y el comportamiento antes y después del cambio. Menciona migraciones, compatibilidad o acciones de despliegue solo cuando correspondan.

Los agentes deben leer y completar la plantilla, incluso al crear una PR mediante CLI o MCP, y actualizar su descripción si cambia el alcance. Las reglas permanentes figuran en [CLAUDE.md](../../CLAUDE.md#merge-requests-et-pull-requests) y [AGENTS.md](../../AGENTS.md).

<a id="licence-des-contributions"></a>

## Concesión de contribuciones

Al enviar una contribución para integrarla en Galeata, aceptas enviarla bajo la [PolyForm Shield 1.0.0](../../LICENSE)Usted debe tener los derechos necesarios para someterlo. Usted conserva sus derechos de autor; no se solicita transferencia de propiedad.

Identifica los materiales de terceros y sus licencias. No envíes código confidencial, secretos ni contenido con licencias incompatibles.

<a id="utilisation-et-forks"></a>

## Uso y tenedor

El uso personal y profesional y las modificaciones están permitidos conforme a las condiciones de la licencia. Se aceptan los forks para contribuir. La licencia no obliga a contribuir. Restringe ofrecer productos competidores, incluso gratuitos, según su texto oficial y excepciones. No bloquea técnicamente las copias ni prohíbe en general los forks en GitHub.
