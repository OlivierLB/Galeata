[English](../en/missions.md) · [Français](../fr/missions.md) · [Español](missions.md) · [Português (Brasil)](../pt-BR/missions.md) · [Deutsch](../de/missions.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="travail-isolé-dans-les-conversations"></a>

# Trabajo aislado en conversaciones

Escribe en **Agentes** como de costumbre. No hay un formulario de misión, un segundo objetivo que indicar ni un segundo agente que elegir. Las instrucciones que recibe el modelo le indican que delegue los cambios mediante las herramientas MCP de misión. Las preguntas simples no crean ninguna copia.

<a id="un-travail-continu"></a>

## Trabajo continuo

Actualmente, cada conversación tiene un único ejecutor secuencial. El piloto coordina las correcciones y reúne los resultados; este flujo de trabajo no orquesta ejecutores en paralelo.

La conversación sigue siendo el piloto. Cuando el agente llama `mission.ensure`, Galeata prepara una copia privada fuera del proyecto y vincula la misión a esta conversación. Las llamadas posteriores reutilizan la misma misión. `mission.send` inicia un ejecutor con el proveedor, modelo y modo de permisos de la conversación, y después le transmite la instrucción. Las correcciones siguientes utilizan la misma copia y sesión si el proveedor permite reanudarla.

Los mensajes disponibles del piloto, subagentes y del ejecutor aparecen directamente en el hilo unificado, en orden cronológico estable, sin abrir otra ventana. El agente principal sigue sin nombre. Los participantes tienen nombres visibles estables, de `Agent Alpha` a `Agent Omega`, seguidos de un sufijo determinista si es necesario. Sus funciones siguen siendo visibles. Estos nombres no afectan a los identificadores ni al comportamiento de los agentes. Los resultados repetidos de llamadas de espera no crean mensajes duplicados. El flujo en directo y las páginas de historial disponibles comparten la misma presentación, con una carga limitada por participante. Las solicitudes de permiso conservan sus controles y el agente destinatario. Los detalles técnicos y las acciones de la misión siguen disponibles en **Trabajo aislado**. No aparece como una segunda pestaña que administrar. Al terminar el turno, Galeata notifica a la conversación piloto para que pueda examinar y presentar el resultado. Un turno terminado no integra ni elimina archivos.

Los ejecutores gestionados no pueden iniciar otras misiones mediante MCP ni modificar el plan de la conversación piloto. Este flujo mantiene los cambios de archivos dentro de la copia, pero no aísla por completo los comandos ni el acceso a la red. Un modelo puede ignorar las instrucciones, por lo que los permisos del proveedor y las solicitudes de autorización siguen siendo importantes. Las comprobaciones ordinarias del proyecto no demuestran la validez de la copia; los informes del agente conservan su procedencia declarada.

El ejecutor de la misión aparece en una única entrada de Subagentes. Los avisos de actividad y el seguimiento del ejecutor utilizan la misma identidad y no duplican el contador. Las solicitudes de permiso pendientes siguen visibles cuando se cierra la vista. Esta entrada ofrece acceso secundario a la actividad, la interrupción, la consulta opcional de cambios y los detalles de limpieza. Ninguna tarjeta de Cambios separada duplica estas funciones. Los subagentes que proporciona el proveedor del agente siguen disponibles sin misión. La actividad y las acciones secundarias se pueden contraer; consultar las diferencias es opcional. Una misión consta de una copia privada y su ejecutor, gestionados por Galeata. La subagentes creados por el proveedor son delegaciones internas de su propia sesión. Mostrarlos no demuestra que haya varias misiones en paralelo ni que se hayan recopilado todos sus resultados. El piloto recibe un resumen limitado y debe comprobar los resultados disponibles.

<a id="intégration-automatique"></a>

## Integración automática

Cuando se completa y verifica todo el trabajo solicitado, el piloto lo declara explícitamente `mission.propose_integration`. Galeata detiene al ejecutor inactivo, comprueba las huellas de la copia y el original, integra todos los cambios y limpia la copia. No es necesario seleccionar archivos ni confirmar la aplicación de cambios. Terminar un turno nunca activa por sí solo esta operación.

Consultar las diferencias sigue siendo opcional mediante **Examinar los cambios**. Los cambios de texto que no se solapan se fusionan a tres bandas. Para los demás conflictos, el servidor conserva la base, el original y el resultado en `.galeata-resolution` dentro de la copia y devuelve `resolution_required` con un `resolutionId`. El piloto transmite estas versiones al ejecutor mediante `mission.send`, le solicita resolver el conflicto con razonamiento y comprobaciones, y después lee `mission.results` y vuelve a declarar que el trabajo está listo con este identificador y la huella actual (`fingerprint`). Un identificador caducado, una huella de resultado antigua o un cambio concurrente en el original impide aplicar la resolución. La fusión técnica no se encarga al usuario. El original vuelve a comprobarse antes de cada escritura. Se permiten hasta tres declaraciones; las condiciones de carrera repetidas exigen investigar sin eliminar los resultados. Los búferes sin guardar pausan la integración. Guardarlos activa un nuevo intento nativo de la declaración registrada. Un registro persistente conserva las huellas y las versiones de base y resultado. Una nueva declaración del propietario reanuda automáticamente una integración interrumpida tras revalidar los originales, sin pedir otra aprobación al usuario. Las escrituras completadas se reconocen y no se repiten. Si el original ha cambiado, Galeata archiva el registro, conserva las versiones y vuelve a la fusión a tres bandas o a la resolución delegada de conflictos. La conversión de recuperación es persistente y no modifica los archivos originales; puede repetirse tras una interrupción. El límite persistente de tres intentos también se aplica a la recuperación. Un error nunca justifica eliminar los resultados.

<a id="nettoyage-et-reprise"></a>

## Limpieza y recuperación

Una vez aplicados todos los cambios, se limpian las copias privadas y se conserva el comprobante. Abandonar una misión requiere confirmación y destruye los cambios no aplicados. Eliminar una conversación detiene a sus ejecutores, pero no borra automáticamente sus copias. Al reanudar la sesión de conversación se recupera la misión gracias a su contexto persistente.

Una integración interrumpida conserva su registro; el piloto puede repetir la declaración de integración para reanudarla. Si un archivo se modifica entretanto, se produce un conflicto; reanudar nunca fuerza una sobrescritura. Una integración incompleta no puede limpiarse desde la interfaz.

<a id="limites"></a>

## Límites

- Linux, Claude Code o Codex instalado. No se requiere ningún repositorio Git ni cuenta remota; no se añade ninguna branch ni metadatos Git al original.
- Los búferes sin guardar impiden preparar la copia inicial y protegen la integración. Guárdalos para permitir la reanudación.
- Como máximo hay dos ejecutores gestionados activos por proyecto. Las conversaciones piloto siguen siendo independientes.
- La copia está limitada a 50.000 entradas, 256 MiB y 2 MiB por archivo. Se rechazan enlaces simbólicos y archivos especiales. Se excluyen metadatos de Git, dependencias, cachés y nombres conocidos de archivos de entorno o claves. Este filtro no detecta todos los posibles secretos.
- La revisión se limita a los primeros 500 archivos; la integración automática incluye todos los cambios. Las vistas previas de texto están limitadas a 128 KiB; los archivos binarios no tienen vista previa textual.
- Una instrucción delegada puede ocupar hasta 32 KiB; cada misión admite como máximo 256 identificadores de instrucción. El resumen devuelto al piloto es limitado. Las salidas detalladas siguen accesibles en la vista de actividad del ejecutor mientras esté disponible su historial.
- Las copias se preparan fuera del hilo de la interfaz, pero todavía no se muestra su progreso detallado ni se puede cancelar la preparación. Los directorios vacíos, los submódulos y las configuraciones que dependen de la ruta no reciben tratamiento especial.
- Un espacio de trabajo antiguo creado mediante la interfaz manual experimental no se asigna arbitrariamente a una conversación ni se elimina automáticamente.
- Los agentes no siguen activos tras cerrar Galeata. El servicio permanente, las tareas recurrentes y la ejecución remota siguen siendo funciones previstas.


<a id="modèle-des-exécutants"></a>

## Modelos de los ejecutores

El piloto conserva su modelo. Para una tarea sencilla, el ejecutor utiliza un modelo de menor coste solo si el catálogo del mismo proveedor identifica uno de forma expresa e inequívoca. De lo contrario, conserva el modelo padre sin anunciar ningún ahorro. El piloto puede elegir un modelo disponible o el perfil padre desde el primer envío. Las tareas complejas utilizan el modelo padre. Si se informa de una dificultad o un fallo de verificación, cualquier cambio requiere justificación. Solo se permite una transición por misión para evitar oscilaciones.

Los cambios se realizan entre turnos, en la misma copia privada, reanudando la sesión cuando CLI lo permite. El catálogo y la confirmación del cambio se esperan durante un plazo limitado sin mantener bloqueados a los agentes. El trabajo no se envía hasta que se confirma el cambio. El modelo efectivo y el motivo aparecen en la entrada de Subagentes existente. Los permisos y las imágenes siguen el flujo habitual. No se inventan precios ni clasificaciones de costes por familia; las descripciones y los nombres nunca influyen en las clasificaciones.


<a id="catalogue-économique-local-versionné"></a>

## Catálogo local de costes con control de versiones

El administrador del equipo puede crear `model-metadata.json` en el directorio global de datos de Galeata (`$XDG_DATA_HOME/dev.olivierlb.galeata`o `~/.local/share/dev.olivierlb.galeata`). Para elegir otro archivo local, define `GALEATA_MODEL_METADATA_SOURCE=/chemin/catalogue.json` en el entorno de inicio de Galeata. Ningún argumento MCP puede cambiar esta ruta. Modificar el archivo no requiere recompilar ni reiniciar; cambiar la variable de entorno requiere reiniciar. No se activa ningún servicio externo adicional ni descarga de precios.

El catálogo `resources/model-metadata.json` contiene su versión, fecha de revisión y fecha de caducidad. Galeata da prioridad a `gpt-6-luna` y `claude-haiku-5-5` para tareas sencillas si CLI los ofrece. La clasificación es específica de cada proveedor y no representa el precio de suscripción. El `claude-fable-5-2` modelo puede utilizar créditos de pago separados. Queda excluido de la clasificación de costes.

Fuentes oficiales: [Codex — modelos](https://developers.openai.com/codex/models), [Codex — precios](https://developers.openai.com/codex/pricing), [Claude — modelos](https://platform.claude.com/docs/en/models/overview), [Claude Code — configuración](https://code.claude.com/docs/en/model-config).

La política se puede distribuir como archivo JSON independientemente del binario. En Preferencias → Agentes, el campo Fuente de metadatos de modelos admite una ruta absoluta; si se deja vacío, se restablece el catálogo global. Los archivos inválidos se rechazan. Este ajuste solo está disponible en la interfaz nativa. La fuente local tiene prioridad sobre la variable de entorno histórica. Para instalar en el directorio global una revisión mantenida por separado, ejecuta:

```sh
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json
# Vérifier aussi l’accessibilité des références officielles, avec délai 10 s et 2 Mio maximum :
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json --verify-sources
```

Sin `--catalog`, el comando instala los datos incluidos en `resources/model-metadata.json`. `--output` permite indicar la ruta seleccionada en Preferencias. El comando rechaza revisiones caducadas o futuras y sustituye el archivo de forma atómica; no prolonga artificialmente las fechas. El responsable del mantenimiento debe revisar las fuentes oficiales, actualizar las entradas (identificadores, perfiles y rangos), fechar la revisión y distribuir el nuevo JSON. La comprobación HTTP verifica la accesibilidad de las referencias y no deduce clasificaciones de su texto. No se anuncia ningún descubrimiento automático de modelos futuros ni actualización silenciosa en línea. Los usuarios pueden aplicar una nueva revisión con el mismo comando, sin editar el JSON ni recompilar Galeata.

Cada entrada puede contener `policy: {"billingScope":"codex-cli-policy","rank":0}`. Se prefiere un rango inferior solo si el padre posee un rango en el mismo ámbito y con el mismo proveedor. Nunca se comparan rangos de ámbitos diferentes. `basis: policy` y un motivo traducido distinguen esta elección de una comparación de precios mediante la API. Los precios estructurados y comparables de API tienen prioridad cuando están disponibles.

Cada entrada requiere `provider` (identificador proporcionado por la CLI Por ejemplo `codex` o `claude`), `modelId` (identificador exacto), `provenance` (referencia verificable o política local explícita), `asOf` y `expiresAt` (segundos Unix), y `capabilities` (lista de perfiles acreditados, `simple` y posiblemente `images`). `cost: null` representa un coste desconocido. Un coste conocido incluye `billing` (`api` o `subscription`), `currency`, `unit`, `input` y `output` (importes no negativos en esa unidad). Los precios de suscripción nunca se comparan con los precios de API ni se clasifican entre ellos. Para las API, solo se comparan monedas y unidades idénticas. Un candidato debe costar como máximo lo mismo que el padre en ambas dimensiones y ser mejor o igual que todos los candidatos comparables. No se presupone ninguna conversión de divisas ni mezcla de precios de entrada y salida. Los perfiles complejo y padre conservan el modelo padre.

El catálogo CLI siempre determina la disponibilidad. Añadir al JSON un identificador nuevo disponible no requiere cambios de código. Las imágenes requieren también la capacidad `images` para la selección por coste. Los costes desconocidos y las unidades incompatibles no se clasifican como precios, aunque una política explícita puede guiar la delegación. Las capacidades ausentes excluyen al candidato. La validez está limitada a 31 días; los archivos están limitados a 256 KiB y 1.024 modelos, y se rechazan entradas duplicadas y campos desconocidos. La `model-metadata-cache.json` caché se sustituye mediante un cambio de nombre tras una validación completa. Si la fuente falta o no es válida, se conserva la última caché válida. Las entradas caducadas se excluyen. `sourceStatus` describe la lectura de la fuente; `status` describe si la decisión es aplicable: `missing` si no hay ningún modelo disponible del proveedor o no existe una base comparable, `stale` si las entradas aplicables están caducadas o fechadas en el futuro, y `fresh` solo cuando existe un candidato vigente. Una caché ilegible se indica mediante `cacheStatus: invalid`. La versión y la procedencia aparecen en la decisión MCP y la entrada de Subagentes. Una caché aún válida puede utilizarse sin conexión; si no lo es, se recurre al modelo padre sin anunciar ahorro.

La decisión se mantiene con cada uno `requestId`. Una instrucción nueva vuelve a leer la fuente; repetir una solicitud devuelve la decisión registrada aunque se haya actualizado después. El cambio de modelo sigue limitado a una transición justificada entre turnos. Solo se leen archivos ordinarios locales; no se utiliza ningún tiempo de espera de red ni endpoint del proveedor. Los tamaños de datos están limitados, pero un sistema de archivos remoto montado en lugar del archivo local puede bloquear sus propias operaciones. Usa un archivo en el disco local.

El API referencias de modelos de [Anthropic](https://platform.claude.com/docs/en/api/http/models) y [OpenAI](https://developers.openai.com/api/reference/resources/models) no ofrecen un contrato común de coste y capacidad para las suscripciones mediante la CLI. Los catálogos CLI normalizados actuales no incluyen costes estructurados ni rangos de política documentados. Por tanto, esta versión utiliza datos de política revisados sin inventar ningún adaptador de precios nativo. No se analiza texto de marketing ni se transmiten datos de las tareas o secretos.


Los alias solo se asocian a un identificador completo cuando la CLI proporciona expresamente `resolvedModel` ; el candidato devuelto sigue siendo el identificador de CLI que se puede seleccionar. No se aplican coincidencias por prefijo, familia ni nombre visible. Si no existe una identidad nativa resuelta o una entrada exacta, el modelo sigue siendo desconocido.
