[English](editor.md) · [Français](../fr/editor.md) · [Español](../es/editor.md) · [Português (Brasil)](../pt-BR/editor.md) · [Deutsch](../de/editor.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="écrire-et-naviguer-dans-le-code"></a>

# Writing and navigating code

The Files section extends Monaco with autosave, semantic navigation, controlled refactoring and project-specific settings. Git, launching, project tests and debugging are outside this scope.

<a id="préserver-le-travail"></a>

## Preserving work

Autosave runs after one second without typing and can be disabled per project. Ctrl+S saves immediately. Writes are serialized by file and protected by the disk stamp. An older response never marks newer edits as saved. A failed write preserves the text and does not repeatedly retry the same content.

In the browser preview, no disk write is attempted: the interface displays « Brouillon local conservé » and disables the Save button.

Drafts are stored locally after 300 ms without typing, when leaving the page and before opening another project. Reopening restores them. If the file on disk has changed, autosave pauses. Compare lets you review both versions; Keep my changes explicitly adopts the new disk version as the base; Reload discards local changes after confirmation. Drafts for missing files are kept so they can be recovered after the file is recreated.

Local storage must be available. An abrupt interruption may lose the latest keystrokes before the next draft save. The browser preview preserves drafts but cannot write to the workstation.

Open files retain their model, undo history, selection and scroll position across tabs. Side-by-side views share a model. The application restores tabs, pins, the second view and language associations. Models and server documents are released when files close.

<a id="comprendre-et-modifier"></a>

## Understanding and editing code

Ctrl+click and F12 open a definition. In JavaScript/TypeScript, Ctrl+clicking an import path opens the file at the first imported symbol's declaration (or the default import). Relative resolution loads the module on demand and uses the built-in TypeScript engine if the external server is unavailable; local aliases, omitted extensions and index files are supported. Imports without symbols open the beginning of the file. The context menu provides a preview and reference search. Result models are loaded on demand to display their content. Alt+Left/Alt+Right navigate previously visited locations. Ctrl+Shift+O searches symbols within the file and Ctrl+T within the project, in the existing temporary palette. These commands are also accessible from the context menu and Ctrl+P palette. No additional toolbar occupies the editor.

The server can provide completion, imports, documentation, signatures, diagnostics, implementations and formatting. F2 and the context menu open Rename; Ctrl+. displays available code actions. Alt+Shift+O or the context menu organizes imports. Actions containing text changes go through a Before/After preview with file selection. Disk and buffers are checked again before applying changes. Stale versions, overlapping changes and paths outside the project are rejected. Changes are applied to buffers with undo support and then follow the autosave setting.

Code actions do not execute server-proposed file creation, move or deletion operations or arbitrary server commands. Definitions outside the project are not opened through this integration.

<a id="recherche-et-confort"></a>

## Search and usability

The existing search remains available through Ctrl+Shift+F. Filters and replace adds file inclusion and exclusion patterns separated by semicolons, for example **/*.{ts,tsx}; src/**. Replacement is literal and case-sensitive, like search. It loads all pages and includes modified buffers. Nothing is replaced before the preview. An operation is limited to 100 files and 8 MiB of preview data; broad searches require more specific filters.

Preferences → Editor includes Saving, Reading and typing, Shortcuts and Language tools. The File menu includes pinning, side-by-side view, renaming and deletion. The bottom bar shows the active file's status and offers the shared language selector. Text fields are validated on blur or Enter; invalid values and storage failures are reported. Shortcuts use Ctrl, Alt, Shift and the key name (F2, F12, Space or a letter). Settings are project-specific.

Format on save is disabled by default. When enabled, formatting finishes before the write and discards results that become stale while typing. The explicitly configured formatter takes precedence, followed by the server, then native Monaco tools for JavaScript/TypeScript, JSON, CSS/SCSS/Less and HTML. The tools use their project configuration.

.editorconfig files are read from the file's directory up to the project root, supporting inheritance, root=true, unset and path patterns. indent_style, indent_size and tab_width configure the model; end_of_line, trim_trailing_whitespace and insert_final_newline normalize the saved text. Content remains UTF-8, consistent with existing file access.

<a id="serveurs-et-formateurs"></a>

## Servers and formatters

The Configure servers and formatters menu stores JSON configuration in the project's local preferences. The application does not automatically install any tools. Commands use structured arguments and a host environment with AppImage variables removed.

Example:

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

Each entry accepts command, args, rootMarkers, settings, initializationOptions and formatter. Formatters receive text on stdin and return only formatted text on stdout; {path} and {relativePath} substitute paths without shell interpretation. Errors leave the buffer recoverable.

The server root is the nearest directory containing a marker, bounded by the project root. Default markers include Cargo.toml, go.mod, pyproject.toml, pyrightconfig.json, tsconfig.json, jsconfig.json and package.json depending on the language. Subprojects can have their own instances. JavaScript and TypeScript share an instance when their configurations are identical.

Presets detect rust-analyzer, pyright-langserver, typescript-language-server, gopls, clangd, vscode-html-language-server, vscode-css-language-server, vscode-json-language-server, yaml-language-server, bash-language-server, vue-language-server, svelteserver, lua-language-server, zls, solargraph and intelephense. Any recognized language can use an explicitly configured server. Availability appears in Preferences → Editor → Language tools; Restart tool forces the tool to be recreated on the next request.

The built-in TypeScript engine only knows about open models. Its syntax diagnostics remain active, but semantic diagnostics come from the project-bound server. This avoids false « module introuvable » caused by missing tsconfig, ambient types and node_modules in the isolated engine. If no server is available, project semantic errors are not evaluated. This state appears in Preferences → Editor → Language tools. Active capabilities depend on what the server actually advertises. Limits are eight instances, 128 documents per instance, 2 MiB per document and 8 MiB per message. Requests time out after eight seconds; formatters after fifteen seconds. Processes stop when switching projects or closing the application. New language.* routes are reserved for the interface, outside MCP.

<a id="couverture-et-vérification"></a>

## Coverage and verification

The first fifty languages have a detection example and syntax highlighting test in tests/fixtures/language-samples.json. Monaco supplies built-in grammars; supplementary grammars provide basic lexical highlighting. Vue and Svelte recognize script blocks using JavaScript/TypeScript, CSS/SCSS/Less style blocks and template expressions; JSX/TSX and HTML use their built-in grammars. This syntax coverage does not guarantee identical semantic capabilities across ecosystems.

Tests include conflicts, undoing preview changes, filtered replacement, orphaned drafts, preferences, mixed-language files and virtualization of a 100,000-line file. Real TypeScript, Python and JSON language services validate navigation, references, completion, signatures, symbols, renaming, import fixes, diagnostics and formatting. Other servers depend on installation and the capabilities of their version.

To rerun tests against real servers in a directory ignored by the repository :

```sh
rtk npm install --prefix src-tauri/target/lsp-validation --no-audit --no-fund --package-lock=false typescript-language-server@4.3.3 typescript@5.9.3 vscode-langservers-extracted@4.10.0 pyright@1.1.407
rtk sh scripts/build-linux-docker.sh check-languages
```

These dependencies are only used for testing; they are not installed globally or embedded in the application.

<a id="matrice-des-cinquante-langages-initiaux"></a>

## Matrix of the first fifty languages

The server column shows the suggested preset without guaranteeing installation. « Configurable » uses the same protocol as LSP and requires an explicit configuration adapted to the selected server. Native formatting is available for JavaScript/TypeScript ; other languages use their server or configured formatter.

| Language | Tested example | Syntax highlighting | Default server |
|---|---|---|---|
| javascript | `sample.js` | Monaco | typescript-language-server |
| typescript | `sample.ts` | Monaco | typescript-language-server |
| python | `sample.py` | Monaco | pyright-langserver |
| java | `Sample.java` | Monaco | Configurable |
| c | `sample.c` | Monaco | clangd |
| cpp | `sample.cpp` | Monaco | clangd |
| csharp | `Sample.cs` | Monaco | Configurable |
| go | `sample.go` | Monaco | gopls |
| rust | `sample.rs` | Monaco | rust-analyzer |
| php | `sample.php` | Monaco | intelephense |
| ruby | `sample.rb` | Monaco | solargraph |
| swift | `sample.swift` | Monaco | Configurable |
| kotlin | `sample.kt` | Monaco | Configurable |
| dart | `sample.dart` | Monaco | Configurable |
| scala | `sample.scala` | Monaco | Configurable |
| r | `sample.r` | Monaco | Configurable |
| julia | `sample.jl` | Monaco | Configurable |
| matlab | `sample.m` | Supplementary lexical highlighting | Configurable |
| lua | `sample.lua` | Monaco | lua-language-server |
| perl | `sample.pl` | Monaco | Configurable |
| shell | `sample.sh` | Monaco | bash-language-server |
| powershell | `sample.ps1` | Monaco | Configurable |
| sql | `sample.sql` | Monaco | Configurable |
| objective-c | `sample.mm` | Monaco | clangd |
| groovy | `sample.groovy` | Supplementary lexical highlighting | Configurable |
| vb | `sample.vb` | Monaco | Configurable |
| fsharp | `sample.fs` | Monaco | Configurable |
| clojure | `sample.clj` | Monaco | Configurable |
| elixir | `sample.ex` | Monaco | Configurable |
| erlang | `sample.erl` | Supplementary lexical highlighting | Configurable |
| haskell | `sample.hs` | Supplementary lexical highlighting | Configurable |
| ocaml | `sample.ml` | Supplementary lexical highlighting | Configurable |
| lisp | `sample.lisp` | Supplementary lexical highlighting | Configurable |
| scheme | `sample.scm` | Monaco | Configurable |
| racket | `sample.rkt` | Supplementary lexical highlighting | Configurable |
| clojurescript | `sample.cljs` | Supplementary lexical highlighting | Configurable |
| coffeescript | `sample.coffee` | Monaco | Configurable |
| crystal | `sample.cr` | Supplementary lexical highlighting | Configurable |
| nim | `sample.nim` | Supplementary lexical highlighting | Configurable |
| zig | `sample.zig` | Supplementary lexical highlighting | zls |
| d | `sample.d` | Supplementary lexical highlighting | Configurable |
| fortran | `sample.f90` | Supplementary lexical highlighting | Configurable |
| cobol | `sample.cob` | Supplementary lexical highlighting | Configurable |
| ada | `sample.adb` | Supplementary lexical highlighting | Configurable |
| pascal | `sample.pas` | Monaco | Configurable |
| asm | `sample.asm` | Supplementary lexical highlighting | Configurable |
| solidity | `sample.sol` | Supplementary lexical highlighting | Configurable |
| vhdl | `sample.vhd` | Supplementary lexical highlighting | Configurable |
| verilog | `sample.v` | Monaco | Configurable |
| tcl | `sample.tcl` | Monaco | Configurable |
