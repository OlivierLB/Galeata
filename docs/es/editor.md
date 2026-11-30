[English](../en/editor.md) · [Français](../fr/editor.md) · [Español](editor.md) · [Português (Brasil)](../pt-BR/editor.md) · [Deutsch](../de/editor.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="écrire-et-naviguer-dans-le-code"></a>

# Escribe y navega en código

La sección de archivos completos de Mónaco con respaldo automático, navegación semántica, refactorización controlada y configuración de proyectos. Git, launch, project testing and debugging son independientes de este perímetro.

<a id="préserver-le-travail"></a>

## Conservación del trabajo

La copia de seguridad automática se activa después de un segundo sin entrada; se desactiva por proyecto. Ctrl+S registra inmediatamente. Los scripts son serializados por archivo y protegidos por el sello de disco. Una vieja respuesta nunca marca las recientes huelgas registradas. Un fracaso retiene el texto y no produce un lazo de retesting del mismo contenido.

En la vista previa del navegador, no se intenta grabar en el disco: la interfaz indica « Brouillon local conservé » y deshabilitar el botón Guardar.

Los borradores se mantienen localmente después de 300 ms sin entrar, en la versión de la página y antes de abrir otro proyecto. Una reapertura los recupera. Si el disco ha cambiado, se suspende la copia de seguridad automática: Comparar permite volver a leer las versiones, Mantenga mis cambios explícitamente adopta la nueva versión del disco como base, Reload abandona los cambios locales después de la confirmación. Los borradores cuyo archivo ha desaparecido se mantienen para la recuperación después de la re-creación.

El almacenamiento local debe estar disponible: una interrupción repentina puede perder los últimos éxitos antes de la próxima grabación del proyecto. La vista previa del navegador mantiene borradores pero no puede escribir al post.

Los archivos abiertos mantienen su plantilla, cancelación, selección y desplazamiento entre pestañas. Las vistas laterales comparten el modelo. La aplicación restaura tabs, pins, segunda vista y asociaciones de idiomas; plantillas de servidor y documentos son liberados cuando los archivos están cerrados.

<a id="comprendre-et-modifier"></a>

## Comprender y modificar

Ctrl+click y F12 abren una definición. In JavaScript/TypeScript, el Ctrl+click en la ruta de una importación abre el archivo a la declaración del primer símbolo importado (o importación por defecto). Resolución relativa carga el módulo bajo demanda y utiliza el motor TypeScript incrustado si el servidor externo falta; se tienen en cuenta alias locales, extensiones omitidas y archivos índice. Importaciones sin símbolo abren el comienzo del archivo. El clic derecho permite su vista previa y búsqueda de referencia. Los resultados tienen plantillas cargadas bajo demanda para mostrar su contenido. Alt+Left/Alt+Right recorre las posiciones visitadas. Ctrl+ Shift+ O busca los símbolos del archivo y Ctrl+T para el proyecto en la paleta temporal existente. Estos comandos también son accesibles con el clic derecho y el Ctrl+ P paleta; No hay bar adicional en el editor.

El servidor puede proporcionar terminación, importación, documentación, firmas, diagnósticos, implementaciones y formato. F2 y clic derecho abren el nombre; Ctrl+. muestra las correcciones disponibles cerca del código. Alt+Shift+ O o clic derecho organiza las importaciones. Las acciones que contienen cambios de texto pasan por una vista previa/después con selección de archivos. El disco y los búferes se revisan antes de la aplicación. Se rechazan versiones obsoletas, solapas y caminos fuera del proyecto. Los cambios se aplican a los buffers con cancelación y luego siguen el ajuste automático de copia de seguridad.

La creación, desplazamiento o eliminación de archivos propuestos por un servidor y comandos arbitrarios del servidor no son ejecutados por las correcciones. Esta conexión no abre definiciones fuera del proyecto.

<a id="recherche-et-confort"></a>

## Investigación y comodidad

La investigación existente sigue siendo accesible por Ctrl+Shift+F. Filtros y patrones de sustitución añaden patrones de archivos para incluir o excluir, separados por semicolon, por ejemplo **/*.{ts,tsx}**. El reemplazo es literal y sensible a casos, como la investigación; carga todas las páginas e incluye búferes modificados. No se aplica ningún reemplazo antes de la vista previa. Una operación se limita a 100 archivos y 8 Mio de vista previa; una búsqueda demasiado amplia requiere filtros más precisos.

Preferencias → Editor reúne las secciones Grabación, Lectura y Entración, Atajos y Herramientas del Idioma. El menú Archivo contiene pinning, vista lado a lado, renombre y eliminación. La barra inferior indica el estado del archivo activo y ofrece el selector de idioma común a la aplicación. Los campos de texto se validan en la salida del campo o con Enter; se reportan valores inválidos y fallos de almacenamiento. Los atajos usan Ctrl, Alt, Shift y el nombre clave (F2, F12, Espacio o letra). Los ajustes pertenecen al proyecto.

El formato de copia de seguridad está deshabilitado por defecto. Una vez activado, termina antes de escribir y abandona un resultado que ha expirado durante la entrada. El entrenador configurado explícitamente es una prioridad, seguido por el servidor, luego las herramientas nativas de Mónaco JavaScript/TypeScript, JSON, CSS/SCSS/Less y HTML. Las herramientas utilizan su configuración de proyecto.

Los archivos .editorconfig se leen desde la carpeta del archivo hasta la raíz del proyecto, con patrones heredados, root=true, unset y path. indent_estilo, indent_Tamaño y ficha_ancho ajuste el modelo; extremo_de la_línea, borde_Sendero_bigote e inserción_Final_newline normalizar el texto guardado. El contenido sigue siendo UTF-8, según el acceso de archivos existente.

<a id="serveurs-et-formateurs"></a>

## Servidores y entrenadores

El menú Configure Servers and Trainers mantiene una configuración JSON en las preferencias locales del proyecto. No hay herramientas instaladas automáticamente por la aplicación. Los comandos se ejecutan con argumentos estructurados y un entorno host limpiado de variables AppImage.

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

Cada entrada acepta comando, args, rootMarkers, settings, inicializationOptions y formatter. Los instructores reciben el texto en stdin y sólo devuelven el texto formateado en stdout; {path} y {relativePath} reemplazan caminos no interpretados con cáscara. Los errores dejan el búfer recuperable.

La raíz del servidor es la carpeta más cercana que contiene un marcador, limitado al proyecto. Los marcadores predeterminados cubren Cargo.toml, go.mod, pyproject.toml, pyrightconfig.json, tsconfig.json, jsconfig.json y package.json según el idioma. Los subproyectos pueden tener sus propios foros. JavaScript y TypeScript compartir una instancia cuando sus configuraciones son idénticas.

Presets detect rust-analyzer, pyright-langserver, typescript-language-servidor, gopls, clangd, vscode-html-language-servidor, vscode-css-language-servidor, vscode-json-language-servidor, yaml-language-servidor Cualquier idioma reconocido puede utilizar un servidor configurado explícitamente. La disponibilidad se muestra en Preferencias → Publisher → Herramientas de Idioma ; Relanzar la herramienta fuerza su re-creación a la siguiente petición.

El motor TypeScript Sólo conoce los modelos abiertos: sus diagnósticos de sintaxis siguen activos, pero los diagnósticos semánticos son proporcionados por el servidor vinculado al proyecto. Esto evita falsificaciones « module introuvable » debido a la ausencia de tsconfig, ambiente y tipos de nodos_módulos en el motor aislado. Si no hay servidor disponible, no se evalúan los errores semánticos del proyecto; Este estado se indica en Preferencias → Editor → Herramientas de Idioma. Las funciones realmente anunciadas por el servidor determinan las capacidades activas. Hasta ocho casos, 128 documentos por procedimiento, 2 documentos Mio y 8 mensajes Mio. Los intercambios tienen un retraso de ocho segundos, los entrenadores quince segundos. Los procesos se detienen cuando se cambia el proyecto o se cierra la aplicación. Nuevas carreteras de idiomas.* están reservados para la interfaz, fuera MCP.

<a id="couverture-et-vérification"></a>

## Cobertura y verificación

Los cincuenta idiomas iniciales tienen un ejemplo de detección y una prueba de coloración en pruebas/fixturas/lengua-samples.json. Mónaco proporciona gramática integrada; gramáticas complementarias garantizan una coloración lexical básica. Ver y Svelte reconocer bloques de script JavaScript/TypeScript, estilo CSS/SCSS/Less y expresiones de plantilla; JSX/TSX y HTML utilizan su gramática incorporada. Esta cobertura sintáctica no promete las mismas capacidades semánticas en todos los ecosistemas.

Las pruebas incluyen conflictos, cancelación de cambios de vista previa, reemplazo filtrado, borradores huérfanos, preferencias, archivos mixtos y virtualización de cien mil archivos de línea. Servicios reales TypeScript, Python y JSON confirman navegación, referencias, finalización, firmas, símbolos, renombre, corrección de importación, diagnóstico y formato. Otros servidores permanecen condicionados por sus capacidades de presencia y versión.

Para reproducir pruebas de servidor reales en una carpeta ignorada repository :

```sh
rtk npm install --prefix src-tauri/target/lsp-validation --no-audit --no-fund --package-lock=false typescript-language-server@4.3.3 typescript@5.9.3 vscode-langservers-extracted@4.10.0 pyright@1.1.407
rtk sh scripts/build-linux-docker.sh check-languages
```

Estas dependencias sólo se utilizan para la prueba; no se instalan globalmente ni se incrustan en la aplicación.

<a id="matrice-des-cinquante-langages-initiaux"></a>

## Matriz de los cincuenta idiomas originales

La columna del servidor indica el preset propuesto, sin garantizar su presencia. « Configurable » utiliza el mismo contrato LSP y requiere una configuración explícita adaptada al servidor seleccionado. Formato nativo está disponible para JavaScript/TypeScript ; otros utilizan su servidor o el entrenador configurado.

| Idioma | Ejemplo probado | Color | servidor inicial |
|---|---|---|---|
| javascript | `sample.js` | Mónaco | servidor de idiomas de tiposcript |
| tiposcript | `sample.ts` | Mónaco | servidor de idiomas de tiposcript |
| Python | `sample.py` | Mónaco | pyright-langserver |
| java | `Sample.java` | Mónaco | Configurable |
| c | `sample.c` | Mónaco | clangd |
| cpp | `sample.cpp` | Mónaco | clangd |
| csharp | `Sample.cs` | Mónaco | Configurable |
| Vamos. | `sample.go` | Mónaco | gopls |
| duro | `sample.rs` | Mónaco | rudo-analyzer |
| php | `sample.php` | Mónaco | intelephense |
| rubí | `sample.rb` | Mónaco | Solargraph |
| rápido | `sample.swift` | Mónaco | Configurable |
| kotlin | `sample.kt` | Mónaco | Configurable |
| Dardo | `sample.dart` | Mónaco | Configurable |
| scala | `sample.scala` | Mónaco | Configurable |
| r | `sample.r` | Mónaco | Configurable |
| julia | `sample.jl` | Mónaco | Configurable |
| matlab | `sample.m` | Lexical suplementario | Configurable |
| lua | `sample.lua` | Mónaco | lua-language-servidor |
| perl | `sample.pl` | Mónaco | Configurable |
| shell | `sample.sh` | Mónaco | bash-language-servidor |
| Powershell | `sample.ps1` | Mónaco | Configurable |
| sql | `sample.sql` | Mónaco | Configurable |
| objetivo-c | `sample.mm` | Mónaco | clangd |
| groovy | `sample.groovy` | Lexical suplementario | Configurable |
| vb | `sample.vb` | Mónaco | Configurable |
| fsharp | `sample.fs` | Mónaco | Configurable |
| clojur | `sample.clj` | Mónaco | Configurable |
| elixir | `sample.ex` | Mónaco | Configurable |
| erlang | `sample.erl` | Lexical suplementario | Configurable |
| Haskell | `sample.hs` | Lexical suplementario | Configurable |
| ocaml | `sample.ml` | Lexical suplementario | Configurable |
| lisp | `sample.lisp` | Lexical suplementario | Configurable |
| esquema | `sample.scm` | Mónaco | Configurable |
| raqueta | `sample.rkt` | Lexical suplementario | Configurable |
| clojurescript | `sample.cljs` | Lexical suplementario | Configurable |
| cafetera | `sample.coffee` | Mónaco | Configurable |
| cristal | `sample.cr` | Lexical suplementario | Configurable |
| Nim | `sample.nim` | Lexical suplementario | Configurable |
| zig | `sample.zig` | Lexical suplementario | zls |
| d | `sample.d` | Lexical suplementario | Configurable |
| Fortran | `sample.f90` | Lexical suplementario | Configurable |
| Cobol | `sample.cob` | Lexical suplementario | Configurable |
| ada | `sample.adb` | Lexical suplementario | Configurable |
| Paschal | `sample.pas` | Mónaco | Configurable |
| Asm | `sample.asm` | Lexical suplementario | Configurable |
| solidez | `sample.sol` | Lexical suplementario | Configurable |
| vhdl | `sample.vhd` | Lexical suplementario | Configurable |
| verilog | `sample.v` | Mónaco | Configurable |
| tcl | `sample.tcl` | Mónaco | Configurable |
