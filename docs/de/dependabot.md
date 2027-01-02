[English](../en/dependabot.md) · [Français](../fr/dependabot.md) · [Español](../es/dependabot.md) · [Português (Brasil)](../pt-BR/dependabot.md) · [Deutsch](dependabot.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="dependabot--traitement-des-retours"></a>

# Dependabot: Updates und Sicherheitsmeldungen

<a id="mises-à-jour-pr-dependabot"></a>

## Updates (PR Dependabot)

`.github/dependabot.yml` öffnet wöchentliche PRs für npm, Cargo und GitHub Aktionen.
Der Workflow `.github/workflows/dependabot-auto-merge.yml` ermöglicht automatische Merges
am GitHub über diese PR nur für:

- Patch-Updates`semver-patch`) ;
- kleinere Updates für eine stabile Version ()`>= 1.0`).

Ein Merge erfolgt erst nach erfolgreichen Pflichtprüfungen in `main`
(`frontend`, `native`). Große Versionssprünge sowie
Minor-Updates einer `0.x` -Version (nach SemVer inkompatibel) erfordern weiterhin manuelle Prüfung.

Voraussetzung für die Repository : Option « Allow auto-merge » aktiviert.

Um die Anzahl der PRs zu begrenzen, werden Patch-Updates in einem
wöchentlichen PR pro Verzeichnis gruppiert (npm-Hauptverzeichnis, crash-relay, Cargo). Minor-
und Major-Updates bleiben je Abhängigkeit ein eigener PR: Ein Minor-Update kann `0.x` kann
die Kompatibilität brechen und sollte nicht gebündelt zusammengeführt werden.

<a id="mises-à-jour-ignorées"></a>

### Ignorierte Updates

| Paket | Ignorierte Updates | Grund | Wann die Regel zu entfernen ist |
| --- | --- | --- | --- |
| `monaco-editor` | geringfügig`0.x`) | 0.58 verschiebt die API TypeScript (`typescriptDefaults`, `getTypeScriptWorker`…) verwendet von `EditorSurface.tsx` und `languageClient.ts` PR #29 hat den Build gebrochen. | Regel entfernen `ignore` am `.github/dependabot.yml` bei der Monaco-Migration. |

<a id="écarts-de-dépendances-imposés"></a>

### Erforderliche Überschreibungen von Abhängigkeiten

| Paket | Installierte Version | Überschriebene Anforderung | Grund | Wann die Regel zu entfernen ist |
| --- | --- | --- | --- | --- |
| `stanza` (Werkzeug zur Dokumentationsübersetzung) | 1.12.2 | `argostranslate` 1.11.0 erfordert `stanza==1.10.1` | 1.10.1 ist für GHSA-v5jw-96jm-7h2c (CVE-2026-54499) anfällig: unsicheres Laden von pickle-Modellen. `scripts/requirements-docs.txt` wird daher mit `pip install --no-deps`. | Zur normalen Installation zurückkehren, wenn ein neues Release von `argostranslate` unterstützt `stanza >= 1.12.2`. |

<a id="alertes-de-sécurité-acceptées"></a>

## Sicherheitswarnungen akzeptiert

Jede abgelehnte Warnung ist hier mit ihrer Begründung aufgeführt.

| Sicherheitsmeldung | Paket | Beschluss | Begründung |
| --- | --- | --- | --- |
| GHSA-wrw7-89jp-8q8g (RUSTSEC-2024-0429) | `glib` 0,18,5 (Rust) | Verworfen: Verwundbarer Code wird nicht verwendet | Transitive Abhängigkeit von Tauri 2 → `gtk` 0.18; ein Upgrade ist erst nach der Migration von Tauri auf GTK 4 möglich. `VariantStrIter` wird weder von Galeata oder dessen Abhängigkeiten. |

Eine automatische Triage-Regel (Settings → Code security → Dependabot rules) schließt
diese Sicherheitsmeldung automatisch, falls sie erneut erscheint. Wenden Sie die Regel nicht auf das gesamte Paket `glib` :
an: Eine künftige tatsächlich erreichbare Schwachstelle würde ausgeblendet.
