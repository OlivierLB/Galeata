[English](../en/dependabot.md) · [Français](../fr/dependabot.md) · [Español](../es/dependabot.md) · [Português (Brasil)](../pt-BR/dependabot.md) · [Deutsch](dependabot.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="dependabot--traitement-des-retours"></a>

# Dependabot: Verarbeitung von Retouren

<a id="mises-à-jour-pr-dependabot"></a>

## Updates (PR Dependabot)

`.github/dependabot.yml` Öffnet wöchentliche PRs für npm, cargo und GitHub Aktionen.
Workflow `.github/workflows/dependabot-auto-merge.yml` Automatisches Merger aktiviert
von GitHub über diese PR nur für:

- Patch-Updates`semver-patch`) ;
- kleinere Updates auf eine stabile Version ()`>= 1.0`).

Die Fusion erfolgt erst nach Verabschiedung der obligatorischen Kontrollen. `main`
(`frontend`, `native`. Es ist immer noch notwendig, von Hand zu lesen: große Updates und
Kleinere Updates einer Version `0.x` (inkompatibel im Sinne von Semver).

Voraussetzungen Seite repository : Option « Allow auto-merge » aktiviert.

Um die Anzahl der PRs zu begrenzen, werden Patch-Updates in einem gruppiert
nur wöchentliche PR pro Verzeichnis (npm root, crash-relay, cargo). Die Wetten
Kleine und große Tage bleiben PR pro Sucht: ein Minderjähriger `0.x` kann
Bruchverträglichkeit und sollte nicht zu einer Charge zusammengeführt werden.

<a id="mises-à-jour-ignorées"></a>

### Unbekannte Updates

| Paket | Unbekannte Updates | Grund | erhöht |
| --- | --- | --- | --- |
| `monaco-editor` | geringfügig`0.x`) | 0,58 movesAPI TypeScript (`typescriptDefaults`, `getTypeScriptWorker`... verwendet von `EditorSurface.tsx` und `languageClient.ts` PR #29 hat den Build gebrochen. | Entfernen der Regel `ignore` von `.github/dependabot.yml` Mit Migration Monaco. |

<a id="écarts-de-dépendances-imposés"></a>

### Verhängte Abhängigkeitsunterschiede

| Paket | Installierte Version | Anforderung ignoriert | Grund | erhöht |
| --- | --- | --- | --- | --- |
| `stanza` (Doc Übersetzungstool) | 1.12.2 | `argostranslate` 1.11.0 erfordert `stanza==1.10.1` | 1.10.1 ist anfällig für GHSA-v5jw-96jm-7h2c (CVE-2026-54499): Modellladung durch unsichere Gurke. `scripts/requirements-docs.txt` wird daher mit `pip install --no-deps`. | Rückkehr zur normalen Installation, wenn neue Version des Pakets `argostranslate` akzeptieren `stanza >= 1.12.2`. |

<a id="alertes-de-sécurité-acceptées"></a>

## Sicherheitswarnungen akzeptiert

Jede abgelehnte Warnung ist hier mit ihrer Begründung aufgeführt.

| Ankündigungen | Paket | Beschluss | Begründung |
| --- | --- | --- | --- |
| GHSA-wrw7-89jp-8q8g (RUSTSEC-2024-0429) | `glib` 0,18,5 (Rust) | Abgelehnt: Verwundbarer Code nicht verwendet | Transitive Abhängigkeit von Tauri 2 `gtk` 0.18; kein Update vor der Umstellung von Tauri auf GTK 4 möglich. `VariantStrIter` wird weder von Galeata Oder seine Süchte. |

Eine Selbsttriage-Regel (Einstellungen → Sicherheitscode → Dependbot-Regeln) wird geschlossen
automatisch diese Nachricht, wenn sie wieder erscheint. Nicht auf das gesamte Paket zielen `glib` :
Eine zukünftige Meinung, die wirklich erreichbar ist, würde maskiert werden.
