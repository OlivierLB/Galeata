[English](../en/editor.md) · [Français](../fr/editor.md) · [Español](editor.md) · [Português (Brasil)](../pt-BR/editor.md) · [Deutsch](../de/editor.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="écrire-et-naviguer-dans-le-code"></a>

# Escritura y navegación por el código

La sección Archivos amplía Monaco con guardado automático, navegación semántica, refactorización controlada y ajustes por proyecto. Git, el lanzamiento, las pruebas del proyecto y la depuración quedan fuera de este alcance.

<a id="préserver-le-travail"></a>

## Conservación del trabajo

El guardado automático se activa tras un segundo sin escribir y puede desactivarse por proyecto. Ctrl+S guarda inmediatamente. Las escrituras se serializan por archivo y se protegen mediante la marca del archivo en disco. Una respuesta anterior nunca marca como guardadas las ediciones más recientes. Una escritura fallida conserva el texto y no reintenta repetidamente el mismo contenido.

En la vista previa del navegador no se intenta escribir en disco: la interfaz muestra « Brouillon local conservé » y desactiva el botón Guardar.

Los borradores se guardan localmente tras 300 ms sin escribir, al salir de la página y antes de abrir otro proyecto. Al volver a abrirlos se restauran. Si el archivo en disco ha cambiado, el guardado automático se pausa. Comparar permite revisar ambas versiones; Conservar mis cambios adopta explícitamente la nueva versión del disco como base; Recargar descarta los cambios locales tras una confirmación. Se conservan los borradores de archivos que faltan para recuperarlos una vez recreado el archivo.

El almacenamiento local debe estar disponible. Una interrupción brusca puede perder las últimas pulsaciones antes del siguiente guardado del borrador. La vista previa del navegador conserva los borradores, pero no puede escribir en el equipo.

Los archivos abiertos conservan su modelo, historial de deshacer, selección y posición de desplazamiento entre pestañas. Las vistas en paralelo comparten un modelo. La aplicación restaura pestañas, fijaciones, la segunda vista y las asociaciones de lenguaje. Al cerrar archivos se liberan los modelos y los documentos del servidor.

<a id="comprendre-et-modifier"></a>

## Comprender y editar código

Ctrl+click y F12 abren una definición. In JavaScript/TypeScript, Ctrl+clic sobre una ruta de importación abre el archivo en la declaración del primer símbolo importado (o la importación predeterminada). La resolución relativa carga el módulo bajo demanda y utiliza el motor integrado de TypeScript si el servidor externo no está disponible; admite alias locales, extensiones omitidas y archivos de índice. Las importaciones sin símbolos abren el inicio del archivo. El menú contextual ofrece una vista previa y una búsqueda de referencias. Los modelos de los resultados se cargan bajo demanda para mostrar su contenido. Alt+Izquierda/Alt+Derecha permiten navegar por las ubicaciones visitadas anteriormente. Ctrl+Mayús+O busca símbolos dentro del archivo y Ctrl+T dentro del proyecto, en la paleta temporal existente. Estos comandos también están disponibles en el menú contextual y la paleta Ctrl+P. No hay ninguna barra de herramientas adicional en el editor.

El servidor puede proporcionar autocompletado, importaciones, documentación, firmas, diagnósticos, implementaciones y formato. F2 y el menú contextual abren Cambiar nombre; Ctrl+. muestra las acciones de código disponibles. Alt+Mayús+O o el menú contextual organizan las importaciones. Las acciones con cambios de texto pasan por una vista previa Antes/Después con selección de archivos. Se vuelven a comprobar el disco y los búferes antes de aplicar cambios. Se rechazan las versiones obsoletas, cambios superpuestos y rutas fuera del proyecto. Los cambios se aplican a los búferes con posibilidad de deshacer y luego siguen el ajuste de guardado automático.

Las acciones de código no ejecutan operaciones de creación, traslado o eliminación de archivos propuestas por el servidor, ni comandos arbitrarios del servidor. Esta integración no abre definiciones fuera del proyecto.

<a id="recherche-et-confort"></a>

## Búsqueda y facilidad de uso

La búsqueda existente sigue disponible mediante Ctrl+Mayús+F. Filtros y reemplazo añade patrones de inclusión y exclusión de archivos separados por punto y coma, por ejemplo **/*.{ts,tsx}; src/**. El reemplazo es literal y distingue mayúsculas de minúsculas, igual que la búsqueda. Carga todas las páginas e incluye los búferes modificados. No se reemplaza nada antes de la vista previa. Una operación se limita a 100 archivos y 8 MiB de datos de vista previa; las búsquedas amplias requieren filtros más específicos.

Preferencias → Editor incluye Guardado, Lectura y escritura, Atajos y Herramientas de lenguaje. El menú Archivo permite fijar, ver en paralelo, renombrar y eliminar. La barra inferior muestra el estado del archivo activo y ofrece el selector de lenguaje compartido. Los campos de texto se validan al perder el foco o pulsar Intro; se notifican valores no válidos y fallos de almacenamiento. Los atajos utilizan Ctrl, Alt, Mayús y el nombre de la tecla (F2, F12, Espacio o una letra). Los ajustes son específicos del proyecto.

El formato al guardar está desactivado por defecto. Cuando está activo, termina antes de la escritura y descarta los resultados que quedan obsoletos mientras se escribe. Tiene prioridad el formateador configurado explícitamente, seguido del servidor y después las herramientas nativas de Monaco para JavaScript/TypeScript, JSON, CSS/SCSS/Less y HTML. Las herramientas utilizan su configuración de proyecto.

Los archivos .editorconfig se leen desde el directorio del archivo hasta la raíz del proyecto, con soporte de herencia, root=true, unset y patrones de rutas. indent_estilo, indent_size y tab_width configuran el modelo; end_of_línea, borde_Sendero_whitespace e insert_final_newline normalizan el texto guardado. El contenido sigue en UTF-8, conforme al acceso a archivos existente.

<a id="serveurs-et-formateurs"></a>

## Servidores y formateadores

El menú Configurar servidores y formateadores guarda la configuración JSON en las preferencias locales del proyecto. La aplicación no instala automáticamente ninguna herramienta. Los comandos utilizan argumentos estructurados y un entorno del host sin variables de AppImage.

Ejemplo:

```json
{
  "python": {
    "command": "pyright-langserver",
    "args": ["--stdio"],
    "rootMarkers": ["pyproject.toml", "pyrightconfig.json"],
    "settings": { "python": { "analysis": { "typeCheckingMode": "basic" } } },
    "formatter": { "command": "black", "args": ["--stdin-filename", "{path}", "-"] }
  }
}
```

Cada entrada acepta comando, args, rootMarkers, settings, inicializationOptions y formatter. Los formadores reciben texto sobre stdin y devuelven sólo texto formateado en stdout; {path} y {relativePath} caminos sustitutos sin interpretación de shell. Los errores dejan el búfer recuperable.

La raíz del servidor es el directorio más cercano que contiene un marcador, sin superar la raíz del proyecto. Los marcadores predeterminados incluyen Cargo.toml, go.mod, pyproject.toml, pyrightconfig.json, tsconfig.json, jsconfig.json y package.json, según el lenguaje. Los subproyectos pueden tener instancias propias. JavaScript y TypeScript compartir una instancia cuando sus configuraciones son idénticas.

Las configuraciones predefinidas detectan rust-analyzer, pyright-langserver, typescript-language-server, gopls, clangd, vscode-html-language-server, vscode-css-language-server, vscode-json-language-server, yaml-language-server, bash-language-server, vue-language-server, svelteserver, lua-language-server, zls, solargraph e intelephense. Cualquier lenguaje reconocido puede usar un servidor configurado explícitamente. La disponibilidad aparece en Preferencias → Editor → Herramientas de lenguaje; Reiniciar herramienta fuerza su recreación en la siguiente solicitud.

El TypeScript solo conoce los modelos abiertos. Sus diagnósticos sintácticos siguen activos, pero los semánticos proceden del servidor vinculado al proyecto. Esto evita falsos « module introuvable » provocados por la ausencia de tsconfig, tipos ambientales y node_modules en el motor aislado. Si no hay servidor disponible, no se evalúan los errores semánticos del proyecto. Este estado aparece en Preferencias → Editor → Herramientas de lenguaje. Las capacidades activas dependen de lo que anuncie realmente el servidor. Los límites son ocho instancias, 128 documentos por instancia, 2 MiB por documento y 8 MiB por mensaje. Las solicitudes tienen un tiempo máximo de ocho segundos; los formateadores, quince segundos. Los procesos se detienen al cambiar de proyecto o cerrar la aplicación. Las nuevas rutas language.* están reservadas a la interfaz, fuera de MCP.

<a id="couverture-et-vérification"></a>

## Cobertura y verificación

Los primeros cincuenta lenguajes tienen un ejemplo de detección y una prueba de resaltado de sintaxis en tests/fixtures/language-samples.json. Monaco proporciona gramáticas integradas; las gramáticas complementarias aportan resaltado léxico básico. Vue y Svelte reconocen los bloques de script mediante JavaScript/TypeScript, bloques de estilo CSS/SCSS/Less y expresiones de plantilla; JSX/TSX y HTML utilizan sus gramáticas integradas. Esta cobertura sintáctica no garantiza capacidades semánticas idénticas entre ecosistemas.

Las pruebas incluyen conflictos, deshacer cambios de vista previa, reemplazo filtrado, borradores huérfanos, preferencias, archivos con lenguajes mixtos y virtualización de un archivo de 100 000 líneas. Los servicios de lenguaje reales de TypeScript, Python y JSON validan la navegación, referencias, autocompletado, firmas, símbolos, cambio de nombre, corrección de importaciones, diagnósticos y formato. Los demás servidores dependen de su instalación y de las capacidades de su versión.

Para volver a ejecutar las pruebas contra servidores reales en un directorio ignorado por repositorio :

```sh
rtk npm install --prefix src-tauri/target/lsp-validation --no-audit --no-fund --package-lock=false typescript-language-server@4.3.3 typescript@5.9.3 vscode-langservers-extracted@4.10.0 pyright@1.1.407
rtk sh scripts/build-linux-docker.sh check-languages
```

Estas dependencias sólo se utilizan para la prueba; no se instalan globalmente ni se incrustan en la aplicación.

<a id="matrice-des-cinquante-langages-initiaux"></a>

## Matriz de los primeros cincuenta lenguajes

La columna de servidor muestra la configuración sugerida sin garantizar su instalación. « Configurable » utiliza el mismo protocolo que LSP y requiere una configuración explícita adaptada al servidor seleccionado. Formato nativo está disponible para JavaScript/TypeScript ; los demás lenguajes usan su servidor o formateador configurado.

| Idioma | Ejemplo probado | Resaltado sintáctico | Servidor predeterminado |
|---|---|---|---|
| javascript | `sample.js` | Mónaco | servidor de idiomas de tiposcript |
| tiposcript | `sample.ts` | Mónaco | servidor de idiomas de tiposcript |
| Python | `sample.py` | Mónaco | pyright-langserver |
| java | `Sample.java` | Mónaco | Configurable |
| c | `sample.c` | Mónaco | clangd |
| cpp | `sample.cpp` | Mónaco | clangd |
| csharp | `Sample.cs` | Mónaco | Configurable |
| go | `sample.go` | Mónaco | gopls |
| rust | `sample.rs` | Mónaco | rust-analyzer |
| php | `sample.php` | Mónaco | intelephense |
| rubí | `sample.rb` | Mónaco | Solargraph |
| rápido | `sample.swift` | Mónaco | Configurable |
| kotlin | `sample.kt` | Mónaco | Configurable |
| Dardo | `sample.dart` | Mónaco | Configurable |
| scala | `sample.scala` | Mónaco | Configurable |
| r | `sample.r` | Mónaco | Configurable |
| julia | `sample.jl` | Mónaco | Configurable |
| matlab | `sample.m` | Resaltado léxico complementario | Configurable |
| lua | `sample.lua` | Mónaco | lua-language-servidor |
| perl | `sample.pl` | Mónaco | Configurable |
| shell | `sample.sh` | Mónaco | bash-language-servidor |
| Powershell | `sample.ps1` | Mónaco | Configurable |
| sql | `sample.sql` | Mónaco | Configurable |
| objetivo-c | `sample.mm` | Mónaco | clangd |
| groovy | `sample.groovy` | Resaltado léxico complementario | Configurable |
| vb | `sample.vb` | Mónaco | Configurable |
| fsharp | `sample.fs` | Mónaco | Configurable |
| clojure | `sample.clj` | Mónaco | Configurable |
| elixir | `sample.ex` | Mónaco | Configurable |
| erlang | `sample.erl` | Resaltado léxico complementario | Configurable |
| haskell | `sample.hs` | Resaltado léxico complementario | Configurable |
| ocaml | `sample.ml` | Resaltado léxico complementario | Configurable |
| lisp | `sample.lisp` | Resaltado léxico complementario | Configurable |
| esquema | `sample.scm` | Mónaco | Configurable |
| raqueta | `sample.rkt` | Resaltado léxico complementario | Configurable |
| clojurescript | `sample.cljs` | Resaltado léxico complementario | Configurable |
| cafetera | `sample.coffee` | Mónaco | Configurable |
| cristal | `sample.cr` | Resaltado léxico complementario | Configurable |
| Nim | `sample.nim` | Resaltado léxico complementario | Configurable |
| zig | `sample.zig` | Resaltado léxico complementario | zls |
| d | `sample.d` | Resaltado léxico complementario | Configurable |
| fortran | `sample.f90` | Resaltado léxico complementario | Configurable |
| cobol | `sample.cob` | Resaltado léxico complementario | Configurable |
| ada | `sample.adb` | Resaltado léxico complementario | Configurable |
| pascal | `sample.pas` | Mónaco | Configurable |
| asm | `sample.asm` | Resaltado léxico complementario | Configurable |
| solidez | `sample.sol` | Resaltado léxico complementario | Configurable |
| vhdl | `sample.vhd` | Resaltado léxico complementario | Configurable |
| verilog | `sample.v` | Mónaco | Configurable |
| tcl | `sample.tcl` | Mónaco | Configurable |
