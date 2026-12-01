[English](../en/translation.md) · [Français](../fr/translation.md) · [Español](translation.md) · [Português (Brasil)](../pt-BR/translation.md) · [Deutsch](../de/translation.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="traduction-de-la-documentation"></a>

# Traducción de la documentación

Francés en francés `docs/fr/` es la fuente editable. Páginas de `docs/en/` se generan automáticamente Argos Translate. versiones en español`docs/es/`), Portugués de Brasil (`docs/pt-BR/`) y alemán (`docs/de/`) se generan a partir del inglés. Todos son publicados en el wiki. El README y el wiki presentan el inglés como una prioridad, con un enlace al francés. El lenguaje de la documentación es independiente de la configuración de la aplicación.

<a id="langue-de-lapplication"></a>

## Idioma de aplicación

La interfaz comienza en inglés. En preferencias generales, la sección Lenguaje le permite elegir Inglés, Francés, Español, Português (Brasil) o Deutsch para todos los proyectos post, luego una excepción para cada campo. Por ejemplo: francés global, Git en inglés. Un dominio sigue el lenguaje global mientras no se definan excepciones. c) Cambiar el idioma general conserve las excepciones; Dos botones eliminar las excepciones o restaurar todo en inglés.

Los cambios se aplican inmediatamente y sincronizan entre ventanas. Abrir archivos, borradores, conversaciones y entradas de diálogo se guardan. Los menús internos de Mónaco permanecen en inglés. Contenido de usuario, respuestas de agente, salidas de pedidos y diagnóstico externo no se traducen. Los antiguos eventos registrados siguen siendo legibles en su idioma original.

Los catálogos de interfaz se mantienen en `src/i18n/en/`, `src/i18n/fr/`, `src/i18n/es/`, `src/i18n/pt-BR/` y `src/i18n/de/`, separado en diez dominios: general, preferencias, archivos, editor, Git, agentes, planes, controles, páginas e integraciones. El inglés define las teclas tipodas; el francés utiliza las mismas teclas y parámetros. Utilice frases completas, parámetros para datos variables y formadores de idiomas para fechas, números y plurales. Los componentes comunes siguen el dominio de llamada.

Para un mensaje guardado en un estado o evento, guardar una referencia de traducción y un texto de copia de seguridad en inglés y luego traducir a la renderización. Los errores nativos usan código estable y parámetros en `src/i18n/errors.json` ; las respuestas MCP mantener un sobre de texto en inglés. Las cuerdas antiguas y los textos de los usuarios nunca se utilizan como claves de traducción. Las preferencias se almacenan en `galeata:i18n`con una versión, lenguaje general y excepciones. Se reporta una copia de seguridad imposible; la elección permanece activa en la ventana.

Compruebe las teclas JSX, ajustes y textos con `npm run i18n:check`, luego pruebas de unidad y rutas del navegador. El escenario `tests/ui/language.spec.ts` cubre el inglés por defecto, idiomas mixtos, persistencia, sincronización y preservación del contenido del editor. Los escenarios históricos utilizan explícitamente una configuración francesa.

<a id="fonctionnement-automatique"></a>

## Operación automática

On `main`, cada modificación de fuentes francesas, glosario o generador lanza flujo de trabajo `Documentation and wiki`. El lanzamiento manual también es posible desde `main`. El flujo de trabajo sólo traduce fragmentos desaparecidos del caché, controla documentos, registra el inglés y su caché en el repository, luego publicar el wiki en la misma ejecución. No hay segundo flujo de trabajo activado por el commit el bot es necesario.

Esta operación utiliza corredores Linux estándar gratuitos para repositories público. No requiere una clave paraAPI Sin suscripción, sin ordenador personal. El token Personal temporario GitHub Las acciones existentes solo se utilizan para guardar archivos y publicar el wiki. Una norma de protección `main` Establecimiento de un commits del bot puede bloquear esta escritura: el fracaso será visible en Acciones, sin publicar una versión parcialmente traducida.

Los modelos francés–inglés 1,9, inglés–español 1.0, inglés–Portuguese 1.9 e inglés–alemán 1.3 se descargan desde Argos y se comprueban por SHA-256 antes de la instalación en un caché aislado. El portugués automático se adapta a los términos brasileños en los catálogos de interfaz. Las dependencias están incrustadas `scripts/requirements-docs.txt`. El modelo utiliza la CPU. Los textos no se envían a API remota; sólo la descarga inicial de dependencias y modelo requiere la red.

<a id="modifier-ou-ajouter-une-page"></a>

## Editar o agregar una página

1. Editar página en `docs/fr/`. Para una nueva página, elija un nombre técnico estable y agregue los enlaces en el resumen.
2. Comience cada página con la navegación del idioma, reemplazando el nombre del archivo:

```md
[English](../en/example.md) · [Français](example.md) · [Español](../es/example.md) · [Português (Brasil)](../pt-BR/example.md) · [Deutsch](../de/example.md)
```

3. Mantenga los comandos, caminos, identificadores y nombres exactos de los botones entre acentos serios. También se conservan los textos en las comillas francesas.
4. Fuentes de comprobación con `npm run docs:check`Antes commit, regenerar los cuatro idiomas con `npm run docs:translate` e incluyen guías y sus caches. El CI de la pull requests comprueba todas las traducciones con `npm run docs:check-translations`, sin descargar un modelo; una traducción obsoleta bloquea la contribución. El flujo de trabajo de publicación revisa de nuevo la generación después de la integración.

Para corregir un término traducido, enmendar el glosario en `docs/translation.json`luego regenerarse. Las entradas `terms` sustituir términos exactos; entradas `phrases` corregir fragmentos completos. No cambie las páginas de inglés directamente o `docs/translation-cache.json`.

<a id="générer-et-vérifier-en-local"></a>

## Generar y verificar localmente

Con Python 3.11 y rizar, crear un ambiente dedicado:

```sh
python3.11 -m venv .venv-docs
. .venv-docs/bin/activate
python -m pip install --no-deps -r scripts/requirements-docs.txt
npm run docs:translate
npm run docs:check
npm run docs:check-translations
python -m unittest discover -s tests -p 'test_translate_docs.py' -v
```

`scripts/requirements-docs.txt` Congela todas las dependencias, incluidas las dependencias indirectas. Opción `--no-deps` instala exactamente estas versiones. Es necesario porque `argostranslate` 1.11.0 requiere `stanza` 1.10.1, que es vulnerable (CVE-2026-54499). See [Dependabot](dependabot.md#écarts-de-dépendances-imposés).

La primera generación instala un modelo de aproximadamente 67 MB. Su caché está dentro. `~/.cache/galeata-docs`, editable con `GALEATA_DOCS_CACHE`. El entorno de pitón y las plantillas permanecen fuera de los archivos rastreados. El caché de los fragmentos traducidos es seguido para evitar retrazar el texto sin cambios entre dos máquinas o ejecuciones. Eliminar una fuente elimina su traducción en la próxima generación.

`docs:check-translations` trabaja sin Argos o red cuando las traducciones están actualizadas. Se comparan los documentos y el caché que se espera de las fuentes; Se detecta un cambio manual de inglés.

<a id="contrôles-et-limites"></a>

## Controles y límites

El generador protege bloques de código, código en línea, destinos de enlace, imágenes y etiquetas HTML. Comprueba los archivos seleccionados, los anclajes locales y la correspondencia de la página. Las páginas inglesas conservan anclas francesas explícitas para enlaces entre guías. El wiki recibe dos conjuntos de páginas separadas, una navegación de idiomas y referencias de las viejas páginas francesas. Las páginas de wiki manuales se guardan.

La traducción automática no garantiza la fidelidad del significado. Examinar en particular las instrucciones de seguridad y los resúmenes de licencias antes de estar orgullosos; el texto oficial [LICENSE](../../LICENSE) Es verdad. Los fragmentos separados por elementos técnicos pueden carecer de contexto. Las imágenes y su posible texto no se traducen.

<a id="attribution-du-modèle"></a>

## Atribución del modelo

Argos Translate es el software licenciado MIT. El modelo empaquetado en inglés-francés se deriva del modelo CC BY 4.0 con licencia OPUS-MT: Jörg Tiedemann y Santhosh Shottingal, « OPUS-MT — Building open translation services for the World »EAMT 2020. Las traducciones se generan de fuentes francesas Galeata ; el modelo se utiliza sin modificación.

Fuentes: [Argos Translate](https://github.com/argosopentech/argos-translate), [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT), [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/), [Facturación GitHub Acciones](https://docs.github.com/en/actions/concepts/billing-and-usage).
