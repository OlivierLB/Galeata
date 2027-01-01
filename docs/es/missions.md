[English](../en/missions.md) · [Français](../fr/missions.md) · [Español](missions.md) · [Português (Brasil)](../pt-BR/missions.md) · [Deutsch](../de/missions.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="travail-isolé-dans-les-conversations"></a>

# Trabajo aislado en conversaciones

Escribe **Agentes** Como siempre. No hay forma de misión, segundo objetivo o segundo agente a elegir. Las instrucciones proporcionadas a la plantilla le piden que delegue los cambios con las herramientas MCP misión. Las preguntas simples no preparan ninguna copia.

<a id="un-travail-continu"></a>

## Trabajo continuo

Actualmente, una conversación sólo tiene un intérprete secuencial. El piloto organiza las correcciones y reúne los resultados; Esta ruta no es un orquestador de trabajadores paralelos.

La conversación sigue siendo el piloto. Cuando el agente llama `mission.ensure`, Galeata preparar una copia privada fuera del proyecto y vincular la misión a esta conversación. Las llamadas repetidas están reutilizando esta misión. `mission.send` lanza un intérprete con el mismo proveedor, modelo y modo de permiso de conversación, y luego le transmite la instrucción. Las siguientes correcciones continúan en la misma copia y sesión cuando el proveedor permite su reanudación.

Los mensajes disponibles del piloto, subagents y ejecutantes leídos directamente en el alambre global, en un orden cronológico estable, sin abrir una ventana dedicada. El principal sigue sin nombre. Los participantes tienen nombres visuales estables, `Agent Alpha` a `Agent Omega`, entonces un sufijo determinista si es necesario ; su papel sigue siendo visible. Estos nombres no cambian los identificadores ni el funcionamiento de los agentes. Los resultados repetidos de las llamadas de espera no crean nuevas burbujas. El flujo directo y las páginas históricas disponibles comparten esta presentación, con una carga limitada por participante. Las solicitudes de autorización mantendrán sus controles y su agente receptor. Los detalles técnicos y las medidas de la misión siguen siendo accesibles **Trabajo aislado**. No aparece como una segunda pestaña para administrar. Al final de su turno, Galeata advierte la conversación piloto para que pueda examinar y presentar el resultado. Una vuelta completa no integra ni elimina archivos.

Los ejecutantes administrados no pueden lanzar otras misiones MCP o modificar el plan de la conversación piloto. Los cambios de archivo permanecen en la copia por este camino; Esto no constituye una contención completa de comandos o acceso a la red. Un modelo puede ignorar sus instrucciones: los derechos del proveedor y las solicitudes de autorización siguen siendo importantes. Los controles ordinarios del proyecto no prueban la validez de la copia; los informes del agente mantienen su procedencia declarada.

La misión de ejecución aparece en una sola entrada de Subagentes. Anuncios de actividad y seguimiento de este intérprete comparten la misma identidad y no duplican el medidor. Las autorizaciones pendientes permanecen visibles cuando la vista está cerrada. Esta entrada da acceso secundario a actividad, interrupción, cambios opcionales y detalles de limpieza; Ninguna tarjeta de cambio autónoma repite este trabajo. El subagents Los proveedores regulares siguen siendo accesibles sin misión. Actividad y acciones secundarias son plegables; el diff sigue siendo una consulta opcional. Una misión es una copia privada y su ejecución es gestionada por GaleataEl subagents El proveedor es una delegación interna en su período de sesiones: su exposición no demuestra múltiples misiones paralelas ni una agregación completa de sus resultados. El piloto tiene un resumen limitado y debe comprobar los resultados disponibles.

<a id="intégration-automatique"></a>

## Integración automática

Cuando se completa y verifica todo el trabajo solicitado, el piloto lo declara explícitamente `mission.propose_integration`. Galeata Deja de actuar en reposo, revisa las huellas de la copia y el original, integra todos los cambios y luego limpia la copia. No se requiere selección de archivos o confirmación de la aplicación. Un simple giro completado nunca activa esta operación.

La consulta de las diferencias sigue siendo opcional con **Cambios de examen**. Los cambios de texto no duplicados se fusionan en tres versiones. Para otros conflictos, el servidor mantiene base, original y resulta en `.galeata-resolution` copia y regreso `resolution_required` con una `resolutionId`. El controlador transmite estas versiones a ejecutar con `mission.send`, le pide una resolución razonada y cheques, luego lee `mission.results` y re-declara trabajos listos con esta identificación y huella actual (`fingerprint`). Un identificador anticuado, una marca de resultado vieja o un cambio concurrente al original prohíbe la aplicación de esta resolución. No se confía ninguna fusión técnica al usuario. El original se reverifica antes de cada escritura. Los intentos se limitan a tres declaraciones; una repetida raza impone una investigación, sin borrar los resultados. Los búferes no registrados imponen una expectativa; su respaldo desencadena un nuevo intento nativo de la declaración ya registrada. La revista duradera mantiene las impresiones y las versiones básicas y de resultados. Una nueva declaración patentada retoma automáticamente la integración interrumpida revalidando los originales, sin nueva validación del usuario. Las entradas ya realizadas son reconocidas y no se repiten. Si el original ha cambiado, Galeata archivar la revista, mantener las versiones y volver por fusión o resolución delegada en tres versiones. La conversión de recuperación es persistente y no cambia ningún archivo original; puede repetirse después de la interrupción. El mostrador persistente de tres intentos también se aplica a las repeticiones. Un error nunca justifica eliminar los resultados.

<a id="nettoyage-et-reprise"></a>

## Limpieza y recuperación

Después de la aplicación completa, se limpian copias privadas y se mantiene el recibo. Un abandono requiere confirmación y destruye cambios no implementados. La supresión de la conversación detiene a sus intérpretes; sus copias no se eliminan automáticamente. Al reanudar la sesión de la conversación, la misión es restaurada gracias a su contexto persistente.

Una integración interrumpida conserva su tronco; el piloto puede repetir la declaración de integración para reanudarlo. Un archivo modificado mientras tanto causa un conflicto; reanudar nunca fuerza una sobreescritura. Una integración incompleta no puede ser limpiada desde la interfaz.

<a id="limites"></a>

## Limits

- Linux, Claude Code o Codex instalado. Ninguno repository Cuenta Git o remota requerida; ninguna branch o metadatos Git se añade al original.
- Los búferes no registrados bloquean la preparación inicial de copias y protegen la integración; ahorrelos para permitir la recuperación.
- No más de dos ejecutantes activos por proyecto. Las conversaciones piloto siguen siendo independientes.
- Copiar limitado a 50.000 entradas, 256 Mio y 2 Mio por archivo. Se rechazan enlaces simbólicos y archivos especiales. Se excluyen metadatos, dependencias, caches y nombres de archivos de entorno o claves conocidas. Este filtro no es una detección exhaustiva de secretos.
- Consulta limitada a los primeros 500 archivos; La integración automática incluye todos los cambios. Texto previsualiza limitado a 128 Kio; binario no tienen vista previa del texto.
- Una instrucción delegada no contiene más de 32 Kio; una misión acepta no más de 256 identificadores instructivos. El resumen devuelto al piloto es limitado. Las salidas detalladas siguen siendo buscables en la actividad de rendimiento mientras su historia esté disponible.
- Las copias están preparadas fuera de la interfaz de hilo, pero su progreso detallado y cancelación quedan por añadir. Carpetas vacías, submódulos y configuraciones dependientes de caminos no tienen procesamiento especializado.
- Un espacio antiguo creado por la interfaz experimental manual no se atribuye arbitrariamente a una conversación y no se elimina automáticamente.
- Los oficiales no permanecerán en servicio después del cierre del servicio GaleataEl servicio permanente, las tareas periódicas y la ejecución remota siguen siendo los acontecimientos previstos.


<a id="modèle-des-exécutants"></a>

## Modelo de intérpretes

El piloto conserva su modelo. Para una tarea sencilla, el ejecutante utiliza un modelo económico sólo si el catálogo del mismo proveedor identifica uno explícitamente e inequívoco. De lo contrario, mantiene el modelo padre sin anunciar ahorros. El conductor puede elegir un modelo disponible o el perfil padre del primer envío. Las tareas complejas utilizan el modelo padre; Después de una dificultad o fracaso de auditoría reportada, una transición requiere justificación. Sólo se permite una transición por misión para evitar oscilaciones.

Los cambios tienen lugar entre las rondas, en la misma copia privada, y la continuación del período de sesiones cuando las rondas CLI Lo permite. El catálogo y la confirmación del cambio se espera por un período limitado sin mantener a los agentes encerrados. Ningún cambio no confirmado activa el envío de trabajo. El modelo y la razón real aparecen en la entrada Subagent existente. Permisos e imágenes siguen el camino habitual. No se inventa ninguna clasificación arancelaria o económica por familia; descripciones y nombres nunca participan en el ranking.


<a id="catalogue-économique-local-versionné"></a>

## Catálogo económico local versionado

El administrador de correos puede crear `model-metadata.json` en el directorio mundial de datos Galeata (`$XDG_DATA_HOME/dev.olivierlb.galeata`o `~/.local/share/dev.olivierlb.galeata`). Para elegir otro archivo local, conjunto `GALEATA_MODEL_METADATA_SOURCE=/chemin/catalogue.json` en el entorno de lanzamiento Galeata. Sin argumentos MCP no permite cambiar este camino. Editar este archivo no requiere recompilación o reiniciar; la variable ambiente requiere una recuperación. No se habilita ningún servicio externo adicional ni descarga de precios.

El catálogo inicial `resources/model-metadata.json` se inicializa automáticamente en la primera decisión, sin configuración. Revisión del 2 de diciembre de 2026, válido 30 días: GPT-6 Luna es preferido a los modelos Codex más poderoso conocido por una tarea simple; Claude Haiku 5.5 es preferido a Sonnet 5.5 y Opus 5.5 cuando el CLI declaran sus identificadores exactos. Estas opciones son una política Galeata de la delegación específica, basada en [Recomendaciones de OpenAI](https://developers.openai.com/api/docs/models), [Usos Codex](https://chatgpt.com/codex/pricing/) y [Haiku 5.5 presentación oficial](https://www.anthropic.com/claude-haiku-5-5)Las capacidades y las filas son decisiones de política editorial; no pretenden medir una tasa de suscripción o garantizar el éxito de una tarea. Los identificadores desconocidos no reciben ningún rango implícito.

La política está disponible independientemente del archivo JSON binario. En Preferencias → Agentes, el campo Fuente de los metadatos modelo permite elegir su camino absoluto; dejando vacío restaura el catálogo global. Se rechaza un expediente inválido. Esta configuración está reservada para la interfaz nativa. La fuente local tiene prioridad sobre la variable de entorno histórico. Para instalar una revisión mantenida por separado en el directorio global, lanzar:

```sh
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json
# Vérifier aussi l’accessibilité des références officielles, avec délai 10 s et 2 Mio maximum :
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json --verify-sources
```

Sin `--catalog`, el comando instala los datos entregados en `resources/model-metadata.json`. `--output` permite apuntar un camino elegido en preferencias. El comando rechaza una revisión caducada o futura y reemplaza el archivo atómicamente; no renueva artificialmente las fechas. El encargado debe revisar las fuentes oficiales, modificar las entradas de datos (identificadores, perfiles y filas), fechar la revisión y distribuir el nuevo JSON. HTTP controla la accesibilidad de las referencias y no deduce ninguna clasificación de su texto. No se anuncia ningún descubrimiento autónomo de futuros modelos ni actualización en línea silenciosa. El usuario puede aplicar una nueva revisión con el mismo comando, sin editar el JSON o reconstruir Galeata.

Cada entrada puede contener `policy: {"billingScope":"codex-cli-policy","rank":0}`. Un rango inferior se prefiere sólo si el padre tiene una fila dentro del mismo perímetro y el mismo proveedor; filas de diferentes perímetros nunca se comparan. `basis: policy` y una razón traducida distingue esta elección de una comparación arancelaria API. Tasas API Las estructuras estructuradas comparables siguen siendo una prioridad cuando existen.

Cada entrada requiere `provider` (identificador CLIPor ejemplo `codex` o `claude`), `modelId` exacto, `provenance` (referencia verificable o política local explícita), `asOf` y `expiresAt` (Seis segundos) y `capabilities` (lista de perfiles certificados, `simple` y posiblemente `images`). `cost: null` representa un costo desconocido. Un costo conocido contiene `billing` (`api` o `subscription`), `currency`, `unit`, `input` y `output` (cifras positivas o nulas en esta unidad). Las tasas de suscripción nunca se comparan con las tasas API o clasificado entre ellos. Para API, sólo se comparan monedas y unidades idénticas; un candidato debe costar tanto como el padre en ambas dimensiones y dominar a todos los candidatos comparables. No se asume ningún tipo de cambio o combinación de precios de entrada/salida. Los perfiles complejos y padres conservan el modelo padre.

El catálogo CLI siempre tiene autoridad para la disponibilidad. Agregar un nuevo ID disponible en JSON es suficiente sin cambiar el código. Las imágenes también requieren capacidad `images` para la selección económica. Los costos no conocidos y las unidades incompatibles no se clasifican como aranceles; Sin embargo, una política explícita puede orientar a la delegación. Las capacidades ausentes excluyen al candidato. El plazo máximo de validez es de 31 días; los archivos se limitan a 256 Kio y 1.024 modelos, con rechazo de duplicados y campos desconocidos. El cache `model-metadata-cache.json` es reemplazado por renombrar después de la validación completa; una fuente ausente o inválida conserva el último caché válido. Queda excluida la entrada vencida. `sourceStatus` describe la lectura de la fuente; `status` describe la aplicabilidad de la decisión: `missing` si no hay modelo disponible del proveedor o ninguna base comparable, `stale` si las entradas aplicables han expirado o han vencido, y `fresh` sólo con un candidato actual. Un caché no legible es reportado por `cacheStatus: invalid`. La versión y el origen figuran en la decisión MCP y entrada Subagentes. Un caché válido se puede utilizar fuera de línea; De lo contrario, el retiro de los padres se aplica sin anunciar ahorros.

La decisión se mantiene con cada uno `requestId`. Una nueva instrucción repite la fuente; un avivamiento de la misma solicitud devuelve su decisión registrada a pesar de una actualización. El cambio modelo sigue limitado a una transición motivada entre torres. La lectura sólo se refiere a los archivos ordinarios locales; no se utiliza retraso de red ni punto final de proveedor. Los volúmenes son limitados, pero un sistema de archivos remoto montado en lugar del archivo local puede bloquear sus propias operaciones: utilizar un archivo en el disco local.

El API modelos oficiales [Antrópico](https://platform.claude.com/docs/en/api/http/models) y [OpenAI](https://developers.openai.com/api/reference/resources/models) no proporcionar un contrato de costo/capacidad común para las suscripciones CLICatálogos CLI Las políticas estandarizadas actuales no tienen un costo estructurado ni un rango de políticas documentadas, por lo que esta versión utiliza datos de política revisados sin inventar un adaptador arancelario nativo. No se analiza ningún texto de marketing y no se transmiten datos secretos ni tareas.


Los alias sólo se reconcilian con un identificador completo si CLI explícitamente `resolvedModel` ; el candidato devuelto sigue siendo el identificador seleccionable del CLI. No se aplica ningún prefijo, familia o nombre. Sin una identidad nativa resuelta o una entrada exacta, el modelo sigue siendo desconocido.
