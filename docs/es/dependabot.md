[English](../en/dependabot.md) · [Français](../fr/dependabot.md) · [Español](dependabot.md) · [Português (Brasil)](../pt-BR/dependabot.md) · [Deutsch](../de/dependabot.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="dependabot--traitement-des-retours"></a>

# Dependabot: devoluciones de procesamiento

<a id="mises-à-jour-pr-dependabot"></a>

## Actualizaciones (PR Dependabot)

`.github/dependabot.yml` Abre PR semanales para npm, carga y GitHub Acciones.
Flujo de trabajo `.github/workflows/dependabot-auto-merge.yml` activa la fusión automática
de la GitHub sobre estas relaciones públicas, sólo para:

- actualizaciones de parches (`semver-patch`) ;
- actualizaciones menores a una versión estable (`>= 1.0`).

La fusión tiene lugar sólo después de que se hayan aprobado los controles obligatorios. `main`
(`frontend`, `native`). Aún es necesario leer a mano: las principales actualizaciones y
actualizaciones menores de una versión `0.x` (incompatible en el sentido de la semver).

Prerequisitos laterales repository : opción « Allow auto-merge » activado.

Para limitar el número de PRs, las actualizaciones de parche se agrupan en uno
sólo semanal PR por directorio (npm root, crash-relay, cargo). Las apuestas
días menores y mayores siguen siendo PR por adicción: un menor `0.x` podrá
romper la compatibilidad y no debe ser fusionado en un lote.

<a id="mises-à-jour-ignorées"></a>

### Actualizaciones desconocidas

| Paquete | Actualizaciones desconocidas | Razón | Criada |
| --- | --- | --- | --- |
| `monaco-editor` | menor de edad`0.x`) | 0,58 movimientosAPI TypeScript (`typescriptDefaults`, `getTypeScriptWorker`...) utilizado por `EditorSurface.tsx` y `languageClient.ts` ; PR #29 rompió la construcción. | Quitar la regla `ignore` de la `.github/dependabot.yml` con migración Mónaco. |

<a id="écarts-de-dépendances-imposés"></a>

### Diferencias de dependencia impuestas

| Paquete | Versión instalada | Requisito ignorado | Razón | Criada |
| --- | --- | --- | --- | --- |
| `stanza` (herramienta de traducción endoc) | 1.12.2 | `argostranslate` 1.11.0 requiere `stanza==1.10.1` | 1.10.1 es vulnerable a GHSA-v5jw-96jm-7h2c (CVE-2026-54499): carga de modelo por pickle inseguro. `scripts/requirements-docs.txt` por lo tanto se instala con `pip install --no-deps`. | Volver a la instalación normal cuando nueva versión del paquete `argostranslate` aceptar `stanza >= 1.12.2`. |

<a id="alertes-de-sécurité-acceptées"></a>

## Alertas de seguridad aceptadas

Cada alerta rechazada se enumera aquí con su justificación.

| Anuncios | Paquete | Decisión | Justificación |
| --- | --- | --- | --- |
| GHSA-wrw7-89jp-8q8g (RUSTSEC-2024-0429) | `glib` 0.18.5 (Rust) | Rechazado: Código Vulnerable no utilizado | Dependencia Transitiva de Tauri 2 → `gtk` 0.18; ninguna actualización posible antes del cambio de Tauri a GTK 4. `VariantStrIter` no es llamado Galeata O sus adicciones. |

Una regla de autotrigo (Configuración → Código de seguridad → Reglas de Dependbot) cierra
automáticamente este aviso si vuelve a aparecer. No apuntar todo el paquete `glib` :
Una opinión futura que es verdaderamente alcanzable sería enmascarada.
