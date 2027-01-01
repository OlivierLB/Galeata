[English](../en/contributing.md) · [Français](../fr/contributing.md) · [Español](contributing.md) · [Português (Brasil)](../pt-BR/contributing.md) · [Deutsch](../de/contributing.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="contribuer-à-galeata"></a>

# Contribuir a Galeata

Se acogen con beneplácito las correcciones y mejoras del proyecto oficial. Para un cambio significativo, primero abra un issue para discutir los requisitos.

1. Crear un tenedor y un branch dedicado a su cambio.
2. Siga las instrucciones [desarrollo](development.md) y el [CLAUDE.md](../../CLAUDE.md).
3. Compruebe los cambios con los comandos apropiados descritos en los [Guía de desarrollo](development.md).
4. Abrir un pull request Siguiente branch `release/X.Y.Z` con el modelo adaptado que se describe a continuación. Antes de la primera etiqueta de la versión, el objetivo es `main`Sólo el siguiente branch preparación de la repository oficial puede entonces abrir un PR a `main` ; ver [proceso de publicación](development.md#cycle-de-publication).

<a id="traductions-obligatoires"></a>

## Traducciones obligatorias

Cada evolución debe ser usable en inglés (en inglés)`en`), francés (`fr`), español (`es`), portugués (`pt-BR`) y alemán (`de`). El inglés sigue siendo el idioma predeterminado y de emergencia.

Cualquier texto añadido o modificado debe tener sus cinco traducciones en el campo correspondiente de `src/i18n/`, con las mismas teclas y parámetros. Esto incluye errores, mensajes persistentes, validaciones, boletines y etiquetas de accesibilidad. El pliegue inglés sirve para la robustez y no reemplaza una traducción faltante. El contenido de usuario, los nombres técnicos y los productos externos siguen sin modificarse.

Compruebe las etiquetas alemanas largas y las ventanas estrechas: ningún botón o campo debe desbordarse, y un cambio de idioma debe mantener las entradas. Use variables visuales existentes.

Para documentación, modifique las fuentes de `docs/fr/`, luego regenerar las cuatro traducciones con `npm run docs:translate`. Incluir las guías generadas y sus caches en la misma contribución. Las instrucciones de generación están en [guía de traducción](translation.md).

Antes de ti commit, corre `npm run i18n:check`, `npm test` y `npm run docs:check-translations`, así como controles de cambio específicos. El CI comprueba catálogos y traducciones de documentos sin descargar una plantilla. Complete la lista multilingüe del modelo MR/PR.

<a id="format-des-mrpr"></a>

## Format of MR/PR

Cada RM (MR)GitLab) o PR (GitHub) utiliza una de estas tres plantillas. El título sigue a las Comisiones Convencionales, por ejemplo `feat: add session search` o `fix: preserve terminal selection` ; la descripción es en francés.

| Tipo | Cuándo utilizarlo | GitHub | GitLab |
| --- | --- | --- | --- |
| Estándar | Función mixta, mejora o cambio | [Modelo predeterminado](../../.github/pull_request_template.md) | [Default](../../.gitlab/merge_request_templates/Default.md) |
| Corrección | Error con comportamiento que se espera recuperar | [Corrección](../../.github/PULL_REQUEST_TEMPLATE/correction.md) | [Corrección](../../.gitlab/merge_request_templates/Correction.md) |
| Mantenimiento | Documentación, dependencias, CI, pruebas solas o refactores sin cambio funcional | [Mantenimiento](../../.github/PULL_REQUEST_TEMPLATE/maintenance.md) | [Mantenimiento](../../.gitlab/merge_request_templates/Maintenance.md) |

On GitHub, el modelo estándar sirve como la descripción predeterminada ; para otro tipo, copiar el contenido del archivo correspondiente. On GitLab, seleccione la plantilla de la lista de plantillas de descripción. Estos modelos serán propuestos por la plataforma una vez integrada en branch Por defecto.

Los tres modelos mantienen los mismos títulos en el mismo orden: **Antecedentes**, **Cambios**, **Verificación**, **Riesgos y despliegue**, **Referencias**Mantener estos títulos, reemplazar las indicaciones con hechos y eliminar los comentarios de ayuda. Una frase por entrada es suficiente para una pequeña RM. A heading without application « Sans objet » con una razón corta.

En los cheques, indicar los comandos efectivamente ejecutados y sus resultados, luego los controles no ejecutados con su razón. Añadir observaciones manuales útiles, incluyendo la modificación visual. Para una corrección, describa la reproducción y el comportamiento antes o después. Mention migration, compatibility or deployment actions only when applicable.

Los agentes deben leer y rellenar la plantilla incluso cuando crean por CLI o MCP, luego actualizar la descripción si el perímetro cambia. Reglas sostenibles [CLAUDE.md](../../CLAUDE.md#merge-requests-et-pull-requests) y [AGENTS.md](../../AGENTS.md).

<a id="licence-des-contributions"></a>

## Concesión de contribuciones

Al presentar una contribución a ser integrada Galeata, usted acepta proponerlo bajo la licencia [PolyForm Shield 1.0.0](../../LICENSE)Usted debe tener los derechos necesarios para someterlo. Usted conserva sus derechos de autor; no se solicita transferencia de propiedad.

Informar artículos de terceros y sus licencias. No presente ningún código, secretos o contenido confidencial cuya licencia sería incompatible.

<a id="utilisation-et-forks"></a>

## Uso y tenedor

El uso personal y profesional y las enmiendas están permitidas en las condiciones de la licencia. Se acoge con agrado la preparación de una contribución. La licencia no obliga a contribuir; restringe el suministro de productos competidores, incluso gratuitamente, según su texto oficial y excepciones. No constituye un bloqueo técnico de copias o una prohibición general de los tenedores GitHub.
