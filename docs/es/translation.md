[English](../en/translation.md) · [Français](../fr/translation.md) · [Español](translation.md) · [Português (Brasil)](../pt-BR/translation.md) · [Deutsch](../de/translation.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="traduction-de-la-documentation"></a>

# Traducción de documentación

Francés en francés `docs/fr/` es la fuente editable. Las páginas de `docs/en/` se generan automáticamente Argos Translate. versiones en español`docs/es/`), portugués de Brasil (`docs/pt-BR/`) y alemán (`docs/de/`) se generan después a partir del inglés. Todas las versiones se publican en el wiki. El README y el wiki dan prioridad al inglés, con un enlace al francés. El idioma de la documentación es independiente del ajuste de la aplicación.

<a id="langue-de-lapplication"></a>

## Idioma de la aplicación

La interfaz se muestra en inglés de forma predeterminada. En Preferencias generales, la sección Idioma permite elegir English, Français, Español, Português (Brasil) o Deutsch para todos los proyectos del dispositivo, con excepciones por ámbito. Por ejemplo: francés global e inglés para Git. Cada ámbito sigue el idioma global salvo que tenga una excepción. Cambiar el idioma global conserva las excepciones. Dos botones permiten eliminar las excepciones o restablecer todo al inglés.

Los cambios se aplican de inmediato y se sincronizan entre ventanas. Los archivos abiertos, borradores, conversaciones y textos de diálogos se conservan. Los menús internos de Monaco siguen en inglés. No se traducen el contenido del usuario, las respuestas de los agentes, las salidas de comandos ni los diagnósticos externos. Los eventos antiguos registrados siguen siendo legibles en su idioma original.

Los catálogos de la interfaz se mantienen en `src/i18n/en/`, `src/i18n/fr/`, `src/i18n/es/`, `src/i18n/pt-BR/` y `src/i18n/de/`, organizados en diez ámbitos: general, preferencias, archivos, editor, Git, agentes, planes, comprobaciones, páginas e integraciones. El inglés define las claves tipadas; el francés usa las mismas claves y parámetros. Utiliza frases completas, parámetros para los datos variables y formatos dependientes del idioma para fechas, números y plurales. Los componentes compartidos siguen el ámbito que los invoca.

Para un mensaje persistido en un estado o evento, guarda una referencia de traducción y un texto inglés de respaldo, y tradúcelo al mostrarlo. Los errores nativos utilizan un código estable y parámetros en `src/i18n/errors.json` ; las respuestas de MCP conservan una envoltura de texto en inglés. Las cadenas antiguas y los textos del usuario nunca se emplean como claves de traducción. Las preferencias se almacenan en `galeata:i18n`con una versión, el idioma global y las excepciones. Se notifican los fallos al guardar; el idioma seleccionado sigue activo en la ventana.

Comprueba las claves, los parámetros y el texto JSX con `npm run i18n:check`y después las pruebas unitarias y los recorridos de navegador. El escenario `tests/ui/language.spec.ts` cubre el inglés predeterminado, los idiomas mixtos, la persistencia, la sincronización y la conservación del contenido del editor. Los escenarios históricos seleccionan explícitamente el francés.

<a id="fonctionnement-automatique"></a>

## Flujo automatizado

On `main`, cualquier cambio en las fuentes francesas, el glosario o el generador activa el flujo de trabajo `Documentation and wiki`. También se puede ejecutar manualmente desde `main`. El flujo de trabajo solo traduce los fragmentos que faltan en la caché, valida los documentos, commits el inglés y su caché en el repositorio y publica después el wiki en la misma ejecución. No hace falta un segundo flujo de trabajo activado por el commit del bot.

Este flujo utiliza ejecutores Linux estándar gratuitos para repositorios públicos. No requiere una clave de traducción para una API , una suscripción ni un ordenador personal encendido. El token emitido temporalmente por GitHub Actions solo se utiliza para commit los archivos y publicar el wiki. Una regla de protección de branch para `main` que prohíba los commits del bot puede impedir la escritura. El fallo aparece en Actions sin publicar una versión parcialmente traducida.

Los modelos francés-inglés 1.9, inglés-español 1.0, inglés-portugués 1.9 e inglés-alemán 1.3 se descargan de Argos y se verifican por SHA-256 antes de instalarlos en una caché aislada. Las traducciones automáticas al portugués se adaptan a la terminología brasileña en los catálogos de la interfaz. Las versiones de las dependencias están fijadas en `scripts/requirements-docs.txt`. El modelo se ejecuta en la CPU. El texto no se envía a una API remota; solo la descarga inicial de dependencias y del modelo necesita acceso a la red.

<a id="modifier-ou-ajouter-une-page"></a>

## Editar o agregar una página

1. Edita la página en `docs/fr/`. Para una página nueva, elige un nombre de archivo técnico estable y añade los enlaces a la tabla de contenidos.
2. Comience cada página con la navegación del idioma, reemplazando el nombre del archivo:

```md
[English](../en/example.md) · [Français](example.md) · [Español](../es/example.md) · [Português (Brasil)](../pt-BR/example.md) · [Deutsch](../de/example.md)
```

3. Conserva los comandos, las rutas, los identificadores y las etiquetas exactas de los botones entre acentos graves. También se conserva el texto entre comillas francesas.
4. Fuentes de comprobación con `npm run docs:check`. Antes del commit, regenerar los cuatro idiomas con `npm run docs:translate` e incluyen guías y sus caches. El CI de la pull requests comprueba todas las traducciones con `npm run docs:check-translations`, sin descargar el modelo. Las traducciones obsoletas bloquean la contribución. El flujo de publicación vuelve a comprobar la generación tras la integración.

Para corregir un término traducido, edita el glosario en `docs/translation.json`, y vuelve a generar las guías. Para corregir una frase, añade el fragmento original exacto y su traducción a `docs/reviewed-translations.json` en el idioma de destino. Las correcciones revisadas prevalecen sobre la traducción automática. Si cambia el texto original, deja de aplicarse la corrección. No edites directamente las guías generadas ni las cachés.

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

`scripts/requirements-docs.txt` fija las versiones de todas las dependencias, incluidas las indirectas. La opción `--no-deps` instala exactamente estas versiones. Es necesario, porque `argostranslate` 1.11.0 requiere `stanza` 1.10.1, que es vulnerable (CVE-2026-54499). See [Dependabot](dependabot.md#écarts-de-dépendances-imposés).

La primera generación instala un modelo de unos 67 MB. Su caché está en `~/.cache/galeata-docs`, configurable mediante `GALEATA_DOCS_CACHE`. El entorno Python y los modelos no se registran en el control de versiones. La caché de fragmentos traducidos sí se registra para evitar retraducir texto intacto entre máquinas o ejecuciones. Eliminar una fuente elimina su traducción en la siguiente generación.

`docs:check-translations` funciona sin Argos ni acceso a la red cuando las traducciones están actualizadas. Compara los documentos y su caché esperados con las fuentes y detecta las ediciones manuales del inglés.

<a id="contrôles-et-limites"></a>

## Comprobaciones y límites

El generador protege los bloques de código, el código en línea, los destinos de enlaces, las imágenes y las etiquetas HTML. Las comprobaciones verifican los archivos enlazados, las anclas locales y la correspondencia de páginas. Las páginas en inglés conservan anclas francesas explícitas para los enlaces entre guías. El wiki recibe dos conjuntos de páginas separados, navegación por idioma y redirecciones desde las antiguas páginas francesas. Las páginas del wiki mantenidas manualmente se conservan.

La traducción automática no garantiza la fidelidad del significado. Revisa con cuidado las instrucciones de seguridad y los resúmenes de licencias antes de confiar en ellos; prevalece el texto oficial de [LICENSE](../../LICENSE) . Los fragmentos separados por elementos técnicos pueden carecer de contexto. Las imágenes y su texto incrustado no se traducen.

<a id="attribution-du-modèle"></a>

## Atribución del modelo

Argos Translate es software con licencia MIT. El modelo francés-inglés empaquetado deriva del modelo OPUS-MT, con licencia CC BY 4.0: Jörg Tiedemann y Santhosh Thottingal, « OPUS-MT — Building open translation services for the World », EAMT 2020. Las traducciones se generan a partir de las fuentes francesas de Galeata ; el modelo se utiliza sin modificación.

Fuentes: [Argos Translate](https://github.com/argosopentech/argos-translate), [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT), [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/), [Facturación GitHub Acciones](https://docs.github.com/en/actions/concepts/billing-and-usage).
