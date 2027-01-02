[English](../en/dependabot.md) · [Français](../fr/dependabot.md) · [Español](dependabot.md) · [Português (Brasil)](../pt-BR/dependabot.md) · [Deutsch](../de/dependabot.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="dependabot--traitement-des-retours"></a>

# Dependabot: gestión de actualizaciones y alertas

<a id="mises-à-jour-pr-dependabot"></a>

## Actualizaciones (PR Dependabot)

`.github/dependabot.yml` abre PR semanales para npm, Cargo y GitHub Acciones.
El flujo de trabajo `.github/workflows/dependabot-auto-merge.yml` permite la fusión automática de
on GitHub sobre estas relaciones públicas, sólo para:

- actualizaciones de parches (`semver-patch`) ;
- actualizaciones menores a una versión estable (`>= 1.0`).

Las fusiones solo se realizan una vez superadas las comprobaciones requeridas en `main`
(`frontend`, `native`). La revisión manual sigue siendo obligatoria para las actualizaciones mayores y
actualizaciones menores de una `0.x` versión (incompatibles según SemVer).

Requisito previo para repositorio : opción « Allow auto-merge » activada.

Para limitar el número de PR, las actualizaciones de parche se agrupan en una
PR semanal por directorio (npm raíz, crash-relay y Cargo). Las actualizaciones menores
y mayores siguen siendo una PR por dependencia: una actualización menor `0.x` podrá
puede romper la compatibilidad y no debe fusionarse por lotes.

<a id="mises-à-jour-ignorées"></a>

### Actualizaciones ignoradas

| Paquete | Actualizaciones ignoradas | Razón | Cuándo eliminar |
| --- | --- | --- | --- |
| `monaco-editor` | menor de edad`0.x`) | 0.58 modifica la API TypeScript (`typescriptDefaults`, `getTypeScriptWorker`…) utilizada por `EditorSurface.tsx` y `languageClient.ts` ; PR #29 rompió la construcción. | Elimina la regla `ignore` on `.github/dependabot.yml` al migrar Monaco. |

<a id="écarts-de-dépendances-imposés"></a>

### Excepciones obligatorias de dependencias

| Paquete | Versión instalada | Requisito sustituido | Razón | Cuándo eliminar |
| --- | --- | --- | --- | --- |
| `stanza` (herramienta de traducción de documentación) | 1.12.2 | `argostranslate` 1.11.0 requiere `stanza==1.10.1` | 1.10.1 es vulnerable a GHSA-v5jw-96jm-7h2c (CVE-2026-54499): carga insegura de modelos pickle. `scripts/requirements-docs.txt` por lo tanto se instala con `pip install --no-deps`. | Vuelve a la instalación normal cuando una nueva versión de `argostranslate` acepte `stanza >= 1.12.2`. |

<a id="alertes-de-sécurité-acceptées"></a>

## Alertas de seguridad aceptadas

Cada alerta rechazada se enumera aquí con su justificación.

| Aviso de seguridad | Paquete | Decisión | Justificación |
| --- | --- | --- | --- |
| GHSA-wrw7-89jp-8q8g (RUSTSEC-2024-0429) | `glib` 0.18.5 (Rust) | Descartado: código vulnerable no utilizado | Dependencia transitiva de Tauri 2 → `gtk` 0.18; no se puede actualizar antes de que Tauri migre a GTK 4. `VariantStrIter` no es llamado Galeata ni sus dependencias. |

Una regla de clasificación automática (Settings → Code security → Dependabot rules) cierra
este aviso automáticamente si vuelve a aparecer. No apliques la regla a todo el paquete `glib` :
porque ocultaría un aviso futuro cuyo código sí fuera alcanzable.
