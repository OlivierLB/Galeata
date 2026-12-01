[English](../en/crash-relay.md) · [Français](../fr/crash-relay.md) · [Español](crash-relay.md) · [Português (Brasil)](../pt-BR/crash-relay.md) · [Deutsch](../de/crash-relay.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="relais-de-plantages--signalement-sans-compte-github"></a>

# Relés de accidentes: informe sin cuenta GitHub

Código: [`services/crash-relay/`](../../services/crash-relay/).

<a id="hébergement-retenu--cloudflare-workers-free"></a>

## Alojamiento: Cloudflare Workers Free

El relé preferido está ahora [`services/crash-relay/cloudflare/`](../../services/crash-relay/cloudflare/). Utiliza un subdominio HTTPS libre `galeata-crashes.<compte>.workers.dev` No se requiere ningún servidor o dominio adquirido. Mantenga la cuenta en **Workers Free** Las cuotas de Obrero Libre y Objeto Sostenible bloquean las operaciones más allá de los límites. No suscribirse a un plan pagado para este servicio.

El Trabajador utiliza el mismo validador y formato de ticket que el relé Node. Un objeto duradero con almacenamiento **SQLite** mantiene hasta 10.000 firmas sin expiración, incluso después de reiniciar, y limita los intentos de escritura general GitHub (creaciones y metros) a **25 por día UTC**, errores incluidos. Un límite de almacenamiento alcanzado rechaza nuevas firmas con 429, sin eliminar los grupos existentes. Otras solicitudes reciben 429 y permanecen en el puesto para un futuro envío. Las firmas ya transmitidas reciben 204 sin nuevas entradas. El almacenamiento sólo contiene firmas, números de los siguientes, identificadores aleatorios de informes, declaraciones y metros; informes completos se envían directamente a GitHub.

Una limitación de nubes de cinco consultas por minuto y IP protege la entrada (aproximado metro por punto de presencia). La IP no se añade al informe ni se almacena por el código de relé. Los cuerpos están limitados a 32 Kio. La aplicabilidad del trabajador está deshabilitada. Una cuota alcanzada nunca produce una falsa confirmación de envío.

<a id="ce-qui-remonte-rapports-schéma-3"></a>

### Qué pasa (Informes de horario 3)

- **Panic Rust** Categoría, archivo y línea Galeata, batería limitada a símbolos Galeata.
- **Señal fatal** (`SIGSEGV`, `SIGABRT`, `SIGBUS`, `SIGILL`, `SIGFPE`, `SIGQUIT`) : grabado por un gestor de señal seguro, entonces el comportamiento original se reanudará.
- **WebKit Display crash** : el proceso web muere mientras la ventana sobrevive (página blanca). El informe sale inmediatamente, sin esperar el avivamiento.
- **error nativo GTK/GLib** : en el avivamiento, la revista del sistema del proceso muerto es releída (`journalctl --user _PID=…`, limitado a 200 líneas y 3 s). Sólo se guardan identificadores: dominio (`Gtk`), nivel, archivo C y línea, función, nombres de biblioteca (`libpixbufloader-svg.so`) e índices (`missing_library`, `gtk_assertion`, `x_io_error`...). No hay mensaje o camino difícil.
- A judgment requested (`SIGTERM`, `SIGHUP`, `SIGINT` : desconexión, `kill`Ctrl+C) **no** un accidente: se observa localmente (`local-*.json`) y nunca transmitido.

Los informes del plan 2 siguen siendo aceptados, con las mismas firmas de agrupación.

<a id="vérifications-locales-sans-compte-cloudflare"></a>

### Comprobaciones locales sin cuenta Cloudflare

```sh
npm ci --prefix services/crash-relay/cloudflare
npm test --prefix services/crash-relay/cloudflare
```

La prueba compila con Wrangler pinned luego utiliza el tiempo de ejecución real `workerd` via Miniflare. LAPI GitHub se simula: validación, negativa de los cuerpos demasiado grandes, fracasos/reposición, deduplicación después de reiniciar, competencia, límite por cliente y techo diario. No se crea ningún boleto real.

<a id="activation-dans-ton-compte"></a>

### Activación en su cuenta

1. Crear o utilizar una cuenta **Cloudflare Workers Free** y elegir su subdominio `workers.dev`.
2. Permitir el despliegue por token Cloudflare se limita a los trabajadores y objetos duraderos en la cuenta. Sigue. token en el system keyring y proporcionarlo temporalmente a Wrangler via `CLOUDFLARE_API_TOKEN`con `CLOUDFLARE_ACCOUNT_ID`. No crear un archivo de token local, `.env` o `.dev.vars` Despejado. Ninguno token se requiere para los cheques locales anteriores.
3. Lanzamiento `npm run deploy --prefix services/crash-relay/cloudflare`. La configuración sólo crea el Trabajador, su limitador y el Objeto Durable SQLite disponible en la oferta gratuita.
4. En el panel Cloudflare, agregue la variable **secreto** `GITHUB_TOKEN` (figurado), con derecho a aparecer en `OlivierLB/Galeata` Sólo. `GITHUB_REPOSITORY` ya está configurado sin secretos. Hasta que tokenEl relé responde 503.
5. Check `/health` (configuración actual), entonces `/ready` : lectura GitHub autenticado sin creación de boletos, resultado caché 15 minutos en el Objeto Durable. Uno token revocado o expirado en menos de 14 días produce 503. La ley publicada en escritura no es probada por esta lectura; validarla una vez con un ticket de prueba explícito. Si GitHub no proporciona el encabezado de caducidad, informe `GITHUB_TOKEN_EXPIRES_AT` (Fecha de ISO) en variables Cloudflare. Sin una fecha disponible, sólo se verifica la validez actual.
6. Guardar la dirección `https://galeata-crashes.<compte>.workers.dev/crashes` en secreto GitHub `GALEATA_CRASH_ENDPOINT` (liberaciones) y **variable** Acciones del mismo nombre: `scripts/install-local.sh` la cama con `gh` para recopilaciones locales, sin escribir en fuentes. Se mantiene sobrecargable por la variable de entorno compilado. Cliente utiliza el agente de usuario Galeata explícita para clientes automatizados `workers.dev`.

El despliegue no es activado por la compilación local. Requiere su cuenta y secreto GitHub El lado de la nube. Respuesta GitHub perdido después de crear un ticket puede producir excepcionalmente un duplicado en recuperación; el protocolo de creación no es estrictamente ideal.

Referencias: [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/), [SQLite Objetos libres duraderos](https://developers.cloudflare.com/durable-objects/platform/pricing/), [address workers.dev and User-Agent](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).

<a id="exploitation-automatisée-sans-abonnement-supplémentaire"></a>

## Funcionamiento automatizado sin suscripción adicional

El repository utiliza corredores Linux estándar GitHub Cuenta de acciones y Cloudflare **Workers Free** existente. No active Trabajadores Pagado, corredor pagado o producto pagado. Los límites libres siguen siendo aplicables.

In GitHub → Configuración → Secretos y variables → Acciones, configure :

- `GALEATA_CRASH_ENDPOINT` : HTTPS dirección final con `/crashes`, transmitido a la recopilación de versiones (tiene precedencia sobre la dirección predeterminada). Una publicación de etiquetas falla si falta.
- `CLOUDFLARE_ACCOUNT_ID` : identificación de la cuenta de despliegue solamente.
- `CLOUDFLARE_API_TOKEN` : token dedicado a la cuenta, derechos Los scripts de los trabajadores Edición y configuración de la cuenta Leer. Límitelo a esta cuenta y déle un vencimiento. No reutilizar una clave global o transmitir la token en una conversación.

Estos valores no se guardan en los archivos rastreados. La dirección del relé se hace necesariamente visible en el binario distribuido. `GITHUB_TOKEN` permanece exclusivamente en los secretos del Trabajador; el flujo de trabajo de despliegue no lo reemplaza.

Flujo de trabajo `Crash relay` pruebas PR sin secretos, luego implementa cambios en el relé en `main` Sólo después de sus pruebas. Un lanzamiento manual desde `main` permite la redistribución. Llamadas de control diarias `/ready` y falla en caso de falta de disponibilidad, token o cerca de la expiración. Permitir notificaciones personales GitHub Acciones para recibir fallas: GitHub → Ajustes → Notificaciones → Acciones. La ejecución planeada depende de GitHub ; pueden ser retrasados y discapacitados después de una larga inactividad repository público.

Los errores alimentan lo mismo issue, ya sea cerrado o no, sin reabrir automáticamente. Una alarma reúne las actualizaciones de intervalos de tiempo, con una reanudación en caso de fracaso o cuota alcanzada. Mantiene el texto de la isla y sólo reemplaza el bloque del medidor. Los informes de Diagrama 2 son deduplicados por ID durante 30 días (máximo 100.000 identificadores). Los viejos informes sin identificación pueden contar sus pruebas. Por lo tanto, el medidor indica los informes recibidos, no un número garantizado de accidentes separados. No se mantiene ningún informe completo en el Objeto Durable.

Durante la migración, las antiguas firmas sin el número de registros permanecen deducidas durante su tiempo de validez; su issue no se importa automáticamente. Respuesta GitHub perdido después de la creación puede producir excepcionalmente un duplicado.

Referencias: [despliegue GitHub Acciones](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/), [Las cuotas de los trabajadores](https://developers.cloudflare.com/workers/platform/limits/), [notificaciones Medidas](https://docs.github.com/en/account-and-profile/managing-subscriptions-and-notifications-on-github/setting-up-notifications/configuring-notifications).

<a id="rapports-et-détection"></a>

## Presentación de informes y detección

La aplicación deja un marcador por proceso y lo elimina en la salida normal. En el próximo lanzamiento se examinan marcadores cuyo proceso ha desaparecido. Las paradas solicitadas identificadas por su señal siguen siendo locales; otras siguen siendo informes pendientes. Varias ventanas activas no se consideran accidentes. Una desaparición sin señal recuperable permanece clasificada como cierre anormal, sin pretender conocer la causa.

El informe enriquecido (schemas 2 y 3) contiene:

- Un identificador aleatorio en relación con la versión y el commit de compilación.
- Linux, arquitectura, versión digital del núcleo y tipo de visualización (Wayland/X11/unknown).
- Fechas de inicio y último instante, duración de sesión y memoria RSS en Kio.
- Los últimos 32 eventos técnicos: nombre de transacción autorizado, fecha, duración, resultado y código de error genérico.
- Para un pánico Rust: categoría (afirmación, incompra, índice, exceso u otro), archivo fuente **de la Galeata** relativa repository, fila, columna y máximo 32 símbolos de llamada Galeata.

Se excluyen mensajes de pánico bruto, caminos absolutos, nombres de usuario, nombres de máquina, argumentos de comandos, contenidos de archivos y conversaciones. El token starter used to distinguish reused PIDs remains only in the local marker and is removed from the sent report.

Una instantánea atómica se registra cada 15 segundos, así como cada error técnico. El pánico causa captura inmediata. La batería depende de los símbolos disponibles en el binario y puede estar vacía en la versión optimizada. El diagrama 3 completa la instantánea con la señal fatal o identificadores nativos disponibles. Para un SIGKILL o un corte sin diagnóstico recuperable, sólo la última instantánea disponible es recuperable: el informe no afirma conocer la causa exacta. Un pánico interceptado por la aplicación también se mantiene al cierre normal.

Los envíos fallidos siguen pendientes para el próximo lanzamiento (16 informes máximo, 32 Kio comparado). Relay validation reconstructs an authorized object and refuses arbitrary technical fields. Las antiguas relaciones mínimas siguen siendo aceptadas por el relé.

Sólo una respuesta HTTP 204 del relé permite al cliente borrar un informe pendiente. Los diagnósticos locales distinguen `crash.report_sent`, `crash.report_rejected` (HTTP 400 ó 413), `crash.report_deferred` (HTTP 429 o 5xx) y `crash.report_failed` (transporte o respuesta inesperada), sin grabar la dirección o el cuerpo de la respuesta. Las pruebas comparan las operaciones nativas permitidas al validador del relé y transmiten un informe WebKit representativo al tiempo real del trabajador con GitHub simulado. Control `/ready` acceso GitHub ; por sí solo no valida la compatibilidad de los informes publicados por la solicitud.

Despliegue [`services/crash-relay/server.mjs`](../../services/crash-relay/server.mjs) con Nodo 24 detrás de un HTTPS proxy que limita la tasa y el tamaño de las consultas. Proporción `GITHUB_TOKEN_FILE` a través del tronco servidor y `GITHUB_REPOSITORY=OlivierLB/Galeata`El token debe tener el derecho publicado por escrito sobre que sólo repository. Nunca se incluye en la aplicación distribuida. El relé consolida los informes con la misma versión, la misma construcción y la misma firma de pánico (fuente, línea, pila) por una hora. Dos causas diferentes de la misma versión producen dos entradas. La deduplicación está en memoria y vuelve a cero si el relé se reinicia.

El relé predeterminado sólo escucha en `127.0.0.1:8787`. `GET /health` devuelve 204 si su configuración está presente (esto no verifica los derechos de token on GitHub). No requiere ninguna cuenta de los usuarios. Los exámenes no envían ningún informe real:API GitHub Está simulado.

<a id="déploiement-préparé"></a>

## Despliegue preparado

Archivos [`galeata-crash-relay.service`](../../services/crash-relay/galeata-crash-relay.service) y [`nginx.conf.example`](../../services/crash-relay/nginx.conf.example) de la `services/crash-relay/` proporcionar una base para un servidor Linux con Nodo 24, nginx y soporte sistematizado `LoadCredentialEncrypted` y `%d` (sistema 252 o posterior).

1. Copiado `services/crash-relay/server.mjs` y `services/crash-relay/core.mjs` menores `/opt/galeata-crash-relay/`, accesible para la lectura por el servicio.
2. Crear secreto cifrado en `/etc/credstore.encrypted/galeata-github-token` con `systemd-creds encrypt --name=github-token - /etc/credstore.encrypted/galeata-github-token`, proporcionando el token en la entrada estándar del maletero del servidor. No lo pongas en la historia de la concha o en la historia de la concha repository.
3. Instala la unidad sistematizada y luego corre `systemctl daemon-reload` y `systemctl enable --now galeata-crash-relay`.
4. Adaptar el dominio y los certificados HTTPS del modelo nginx, luego comprobar `nginx -t` antes de recargar. El modelo limita la velocidad de flujo y el tamaño de los engranajes; los accesos HTTP no se registran.
5. Check `curl --fail http://127.0.0.1:8787/health`, luego configure la dirección de compilación pública a continuación. La creación de un primer billete de prueba real debe ser un cheque explícito en el repository elegido.

Estos modelos no se ejecutan automáticamente en la estación de desarrollo. Se debe proporcionar hosting, dominio y maletero servidor para activar el servicio.

Compilar la aplicación con `GALEATA_CRASH_ENDPOINT=https://votre-service/crashes` definido en el ambiente de compilación Rust. La variable también debe ser transmitida al contenedor si la compilación utiliza Docker. Sin esta configuración, los informes siguen siendo locales; ningún envío se anuncia como exitoso. El relé se proporciona pero no se despliega por esta modificación.

Contrato GitHub : https://docs.github.com/en/rest/issues/issues#create-an-issue

Referencias del despliegue: [credenciales](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#Credentials), [Limitación de flujo Nginx](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html).
