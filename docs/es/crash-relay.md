[English](../en/crash-relay.md) · [Français](../fr/crash-relay.md) · [Español](crash-relay.md) · [Português (Brasil)](../pt-BR/crash-relay.md) · [Deutsch](../de/crash-relay.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="relais-de-plantages--signalement-sans-compte-github"></a>

# Servicio de retransmisión de informes de fallos: notificación sin cuenta a GitHub

Código: [`services/crash-relay/`](../../services/crash-relay/).

<a id="hébergement-retenu--cloudflare-workers-free"></a>

## Alojamiento elegido: Cloudflare Workers Free

El relé preferido está ahora [`services/crash-relay/cloudflare/`](../../services/crash-relay/cloudflare/). Utiliza un subdominio HTTPS libre `galeata-crashes.<compte>.workers.dev` No se requiere ningún servidor o dominio adquirido. Mantenga la cuenta en **Workers Free** ; las cuotas gratuitas de Worker y Durable Object bloquean las operaciones que superen los límites. No contrates un plan de pago para este servicio.

El Trabajador utiliza el mismo validador y formato de ticket que el relé Node. Un objeto duradero con almacenamiento **SQLite** conserva hasta 10 000 firmas sin caducidad, incluso tras reinicios, y limita el total de intentos de escritura en GitHub (issue creación y actualizaciones de contadores) a **25 por día UTC**, incluidos los errores. Al alcanzar el límite de almacenamiento, las nuevas firmas se rechazan con HTTP 429 sin eliminar los grupos existentes. Las solicitudes adicionales reciben HTTP 429 y permanecen en el equipo para un reintento posterior. Las firmas ya enviadas reciben HTTP 204 sin una nueva issue. El almacenamiento solo contiene firmas y números de issues, identificadores aleatorios de informes, estados y contadores; los informes completos se envían directamente a GitHub.

Un límite de Cloudflare de cinco solicitudes por minuto y por IP protege el punto de entrada (contador aproximado por punto de presencia). El código del servicio no añade las direcciones IP a los informes ni las almacena. Los cuerpos de las solicitudes se limitan a 32 KiB. La observabilidad de la aplicación Worker está desactivada. Alcanzar una cuota nunca genera una confirmación falsa de envío.

<a id="ce-qui-remonte-rapports-schéma-3"></a>

### Qué datos se envían (esquema 3)

- **Pánico de Rust** : categoría, archivo y línea de Galeata, con la pila de llamadas limitada a los símbolos de Galeata.
- **Señal fatal** (`SIGSEGV`, `SIGABRT`, `SIGBUS`, `SIGILL`, `SIGFPE`, `SIGQUIT`): lo registra un manejador de señales seguro y luego se reanuda el comportamiento original.
- **Fallo de visualización de WebKit** : el proceso web termina mientras la ventana permanece abierta (página en blanco). El informe se envía de inmediato, sin esperar al reinicio.
- **Error nativo de GTK/GLib** : al reiniciar, se vuelve a leer el registro del sistema del proceso terminado (`journalctl --user _PID=…`, limitado a 200 líneas y 3 s). Sólo se guardan identificadores: dominio (`Gtk`), nivel, archivo C y línea, función, nombres de biblioteca (`libpixbufloader-svg.so`) e índices (`missing_library`, `gtk_assertion`, `x_io_error`…). No se conservan mensajes sin procesar ni rutas.
- Un cierre solicitado (`SIGTERM`, `SIGHUP`, `SIGINT` : cierre de sesión, `kill`, Ctrl+C) se considera **no** un fallo: se registra localmente (`local-*.json`) y nunca transmitido.

Los informes del esquema 2 se siguen aceptando con las mismas firmas de agrupación.

<a id="vérifications-locales-sans-compte-cloudflare"></a>

### Comprobaciones locales sin cuenta Cloudflare

```sh
npm ci --prefix services/crash-relay/cloudflare
npm test --prefix services/crash-relay/cloudflare
```

La prueba compila con una versión fija de Wrangler y luego utiliza el entorno real `workerd` mediante Miniflare. El API GitHub se simula: validación, rechazo de cuerpos demasiado grandes, fallos y reintentos, deduplicación tras reinicios, concurrencia, límites por cliente y tope diario. No se crea ninguna issue real.

<a id="activation-dans-ton-compte"></a>

### Activación en tu cuenta

1. Crear o utilizar una cuenta **Cloudflare Workers Free** y elegir su subdominio `workers.dev`.
2. Permitir el despliegue por token de Cloudflare limitado a Workers y Durable Objects de tu cuenta. Conserva el token en el llavero del sistema y proporciónalo temporalmente a Wrangler mediante `CLOUDFLARE_API_TOKEN`, con `CLOUDFLARE_ACCOUNT_ID`. No crees un archivo que contenga el token localmente, `.env` o `.dev.vars` en texto plano. No se requiere ningún token se requiere para los cheques locales anteriores.
3. Lanzamiento `npm run deploy --prefix services/crash-relay/cloudflare`. La configuración sólo crea el Trabajador, su limitador y el Objeto Durable SQLite disponible en el plan gratuito.
4. En el panel Cloudflare, agregue la variable **secreto** `GITHUB_TOKEN` (cifrada), con permiso de escritura de incidencias en `OlivierLB/Galeata` únicamente. `GITHUB_REPOSITORY` ya está configurado sin secretos. Hasta que token , el relé devuelve HTTP 503.
5. Check `/health` (configuración actual), entonces `/ready` : lectura autenticada de GitHub sin crear ninguna issue, con el resultado en caché durante 15 minutos en el Durable Object. Un token revocado o que caduque en menos de 14 días devuelve HTTP 503. Esta lectura no demuestra el permiso de escritura de incidencias; compruébalo una vez creando explícitamente una issue de prueba. Si GitHub no proporciona la cabecera de caducidad, configura `GITHUB_TOKEN_EXPIRES_AT` (Fecha de ISO) en variables Cloudflare. Sin una fecha disponible, sólo se verifica la validez actual.
6. Guardar la dirección `https://galeata-crashes.<compte>.workers.dev/crashes` en secreto GitHub `GALEATA_CRASH_ENDPOINT` (liberaciones) y **variable** Acciones del mismo nombre: `scripts/install-local.sh` lo lee mediante `gh` para compilaciones locales sin escribirlo en el código fuente. Se puede sobrescribir mediante la variable de entorno de compilación. El cliente utiliza un User-Agent explícito Galeata para clientes automatizados en `workers.dev`.

Una compilación local no despliega por sí sola el servicio. El despliegue requiere tu cuenta y el GitHub secreto en Cloudflare. Una respuesta de GitHub perdida tras la creación de una issue puede crear excepcionalmente un duplicado al reintentar; el protocolo de creación de una issue no es estrictamente idempotente.

Referencias: [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/), [SQLite Durable Objects en el plan gratuito](https://developers.cloudflare.com/durable-objects/platform/pricing/), [address workers.dev and User-Agent](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).

<a id="exploitation-automatisée-sans-abonnement-supplémentaire"></a>

## Funcionamiento automatizado sin suscripción adicional

El repositorio es público y utiliza los runners estándar de Linux de GitHub Actions y la cuenta de Cloudflare existente en **Workers Free** . No actives Workers Paid, runners de pago ni ningún producto de pago. Los límites del plan gratuito siguen siendo aplicables.

In GitHub → Configuración → Secretos y variables → Acciones, configure :

- `GALEATA_CRASH_ENDPOINT` : HTTPS dirección final con `/crashes`, proporcionada a las compilaciones de publicación (sustituye a la dirección predeterminada). La publicación por etiqueta falla si no está presente.
- `CLOUDFLARE_ACCOUNT_ID` : identificador de la única cuenta de despliegue.
- `CLOUDFLARE_API_TOKEN` : token dedicado a esta cuenta, con permisos Workers Scripts Edit y Account Settings Read. Limítalo a esta cuenta y establece una fecha de caducidad. No reutilices una clave global ni compartas el token en una conversación.

Estos valores no se almacenan en los archivos versionados. La dirección del servicio es necesariamente visible en el binario distribuido. `GITHUB_TOKEN` permanece exclusivamente entre los secretos del Worker; el flujo de despliegue no lo sustituye.

El flujo de trabajo `Crash relay` comprueba las PR sin secretos y después despliega los cambios del servicio en `main` solo si supera las pruebas. Un lanzamiento manual desde `main` permite volver a desplegar. La comprobación diaria llama a `/ready` y falla si el servicio no está disponible, el token no es válido o se acerca su caducidad. Activa las notificaciones personales de GitHub Actions para recibir avisos de fallos: GitHub → Settings → Notifications → Actions. Las ejecuciones programadas dependen de GitHub ; pueden retrasarse o desactivarse después de largos periodos de inactividad en el repositorio público.

Las apariciones actualizan la misma issue aunque esté cerrada, sin volver a abrirla automáticamente. Una alarma agrupa las actualizaciones de contadores cada hora y reintenta tras un fallo o superar la cuota. Conserva el texto de la issue y sustituye solo el bloque de contadores. Los informes del esquema 2 se deduplican por identificador durante 30 días (hasta 100.000 identificadores). Los informes antiguos sin identificador pueden contar reintentos. Por tanto, el contador representa informes recibidos, no un número garantizado de fallos distintos. No se almacena ningún informe completo en el Durable Object.

Durante la migración, las firmas antiguas sin un issue siguen deduplicados durante su período de validez de una hora; el issue asociada no se importa automáticamente. Una respuesta de GitHub perdida tras la creación aún puede causar excepcionalmente un duplicado.

Referencias: [despliegue GitHub Acciones](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/), [Las cuotas de los trabajadores](https://developers.cloudflare.com/workers/platform/limits/), [notificaciones Medidas](https://docs.github.com/en/account-and-profile/managing-subscriptions-and-notifications-on-github/setting-up-notifications/configuring-notifications).

<a id="rapports-et-détection"></a>

## Presentación de informes y detección

La aplicación deja un marcador por proceso y lo elimina al salir normalmente. En el siguiente inicio se examinan los marcadores de procesos que ya no existen. Los cierres solicitados identificados por su señal permanecen en el equipo; los demás se convierten en informes pendientes. Tener varias ventanas activas no se considera un fallo. La desaparición de un proceso sin señal recuperable se clasifica como cierre anómalo, sin afirmar que se conozca la causa.

El informe ampliado (esquemas 2 y 3) contiene:

- Un identificador aleatorio por informe, la versión y el commit utilizado para la compilación.
- Linux, arquitectura, versión numérica del kernel y tipo de pantalla (Wayland/X11/desconocido).
- Fechas de inicio y de la última instantánea, duración de sesión y memoria RSS en KiB.
- Los últimos 32 eventos técnicos: nombre de la operación permitida, fecha, duración, resultado y código de error genérico.
- Para un pánico de Rust: categoría (assertion, unwrap, index, desbordamiento u otra), archivo de código fuente **on Galeata** relativo al repositorio, línea, columna y un máximo de 32 símbolos de llamada de Galeata.

Se excluyen los mensajes de pánico sin procesar, rutas absolutas, nombres de usuario, nombres de equipos, argumentos de comandos, contenidos de archivos y conversaciones. El token que permite distinguir los PID reutilizados permanece únicamente en el marcador local y se retira del informe enviado.

Se guarda una instantánea atómica cada 15 segundos y en cada error técnico. Un pánico provoca una captura inmediata. La pila de llamadas depende de los símbolos disponibles en el binario y puede estar vacía en una versión optimizada. El esquema 3 añade a la instantánea la señal fatal o los identificadores nativos disponibles. En caso de SIGKILL o de una interrupción sin diagnóstico recuperable, solo se puede recuperar la última instantánea disponible; el informe no afirma conocer la causa exacta. Los pánicos interceptados por la aplicación también se conservan al cerrar normalmente.

Los envíos fallidos quedan pendientes hasta el siguiente inicio (un máximo de 16 informes de 32 KiB cada uno). La validación del servicio reconstruye un objeto con campos permitidos y rechaza los campos técnicos arbitrarios. Los informes mínimos antiguos se siguen aceptando.

Sólo una respuesta HTTP 204 del relé permite al cliente borrar un informe pendiente. Los diagnósticos locales distinguen `crash.report_sent`, `crash.report_rejected` (HTTP 400 ó 413), `crash.report_deferred` (HTTP 429 o 5xx) y `crash.report_failed` (transporte o respuesta inesperada), sin registrar la dirección ni el cuerpo de la respuesta. Las pruebas comparan las operaciones nativas permitidas con el validador del servicio y envían un informe representativo de WebKit al entorno de ejecución real del Worker, con GitHub simulado. La comprobación `/ready` verifica el acceso a GitHub ; por sí sola no comprueba la compatibilidad con los informes emitidos por la aplicación.

Desplegar [`services/crash-relay/server.mjs`](../../services/crash-relay/server.mjs) con Node 24 detrás de un proxy HTTPS que limite la frecuencia y el tamaño de las solicitudes. Proporciona `GITHUB_TOKEN_FILE` mediante el almacén de secretos del servidor y `GITHUB_REPOSITORY=OlivierLB/Galeata`. La token debe tener permiso de escritura de incidencias únicamente para este repositorio. Nunca se incluye en la aplicación distribuida. Durante una hora, el servicio agrupa los informes con la misma versión, compilación y firma de pánico (archivo fuente, línea y pila de llamadas). Dos causas diferentes de la misma versión crean por tanto dos issues. La deduplicación se realiza en memoria y se reinicia si el servicio vuelve a iniciarse.

El relé predeterminado sólo escucha en `127.0.0.1:8787`. `GET /health` devuelve 204 si su configuración está presente (esto no verifica los derechos de token on GitHub). Los usuarios no necesitan ninguna cuenta. Las pruebas no envían informes reales: el API GitHub se simula.

<a id="déploiement-préparé"></a>

## Plantillas de despliegue

Archivos [`galeata-crash-relay.service`](../../services/crash-relay/galeata-crash-relay.service) y [`nginx.conf.example`](../../services/crash-relay/nginx.conf.example) on `services/crash-relay/` proporcionan una base para un servidor Linux con Node 24, nginx y systemd compatible con `LoadCredentialEncrypted` y `%d` (sistema 252 o posterior).

1. Copiado `services/crash-relay/server.mjs` y `services/crash-relay/core.mjs` menores `/opt/galeata-crash-relay/`, accesible para la lectura por el servicio.
2. Crear secreto cifrado en `/etc/credstore.encrypted/galeata-github-token` con `systemd-creds encrypt --name=github-token - /etc/credstore.encrypted/galeata-github-token`, proporcionando el token por la entrada estándar desde el almacén de secretos del servidor. No lo incluyas en el historial del shell ni en el repositorio.
3. Instala la unidad sistematizada y luego corre `systemctl daemon-reload` y `systemctl enable --now galeata-crash-relay`.
4. Adapta el dominio y los certificados HTTPS de la plantilla de nginx y luego comprueba `nginx -t` antes de recargar. La plantilla limita la frecuencia de solicitudes y el tamaño de los informes; los accesos HTTP no se registran.
5. Check `curl --fail http://127.0.0.1:8787/health`, luego configura el punto de entrada público de compilación indicado más abajo. La creación de la primera issue de prueba real debe ser una comprobación explícita en el repositorio elegido.

Estas plantillas no se ejecutan automáticamente en el equipo de desarrollo. Para activar el servicio debes proporcionar alojamiento, un dominio y un almacén de secretos del servidor.

Compilar la aplicación con `GALEATA_CRASH_ENDPOINT=https://votre-service/crashes` definida en el entorno de compilación de Rust. Proporciona también la variable al contenedor si se compila con Docker. Sin esta configuración, los informes permanecen en el equipo; no se confirma ningún envío como correcto. El servicio se proporciona, pero este cambio no lo despliega.

Contrato GitHub : https://docs.github.com/en/rest/issues/issues#create-an-issue

Referencias del despliegue: [credenciales de systemd](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#Credentials), [limitación de frecuencia de solicitudes en nginx](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html).
