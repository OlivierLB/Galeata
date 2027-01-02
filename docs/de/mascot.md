[English](../en/mascot.md) · [Français](../fr/mascot.md) · [Español](../es/mascot.md) · [Português (Brasil)](../pt-BR/mascot.md) · [Deutsch](mascot.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="mascotte-tortue"></a>

# Schildkrötenmaskottchen

Die Schildkröte erscheint unten in der Navigationsleiste anstelle des bisherigen persönlichen Bereichs. Sie bleibt auf jeder Seite sichtbar und reagiert auf tatsächliche Anwendungsaktivität. Berechtigungsanfragen, Fragen oder auf Freigabe wartende Pläne haben Vorrang, auch in anderen Konversationen. Ihr Zustand ist beim Überfahren mit der Maus und für Bildschirmleseprogramme zugänglich, ohne Beschriftung unter der Figur. Ereignisse von Claude Code und Codex werden weiterhin angezeigt, wenn Befehle verborgen sind in « Texte uniquement ».

| Veranstaltung | Animation |
| --- | --- |
| Ruhezeit | Schaut sich um |
| Agent denkt nach oder startet | Denkt nach |
| Antwort oder Textänderung | Schreiben |
| Von der AI | Schreiben |
| Von der AI | Denkt nach |
| Werkzeugausführung | Breakdance |
| Git-Kommando im Gange fetch, pull, push, commit, Branch, Merge, stash, Index ... | Breakdance bis zum Abschluss der Anfrage |
| Mittelbindung, push oder Merge erfolgreich | Großer Jubel |
| Weitere erfolgreiche Git-Aktion | Sprung |
| Erstellen, Umbenennen, Löschen oder Speichern einer Datei | Schreiben, dann ein Sprung |
| Datei geöffnet oder Suche abgeschlossen | Schaut sich um |
| Projektsuche oder Diff-Ansicht geöffnet | Denkt nach |
| Prüfung gestartet über Galeata | Breakdance, dann Jubel oder eine unbeholfene Bewegung je nach Ergebnis |
| Öffnen des Terminals | Breakdance und Feiern |
| Berechtigungsanfrage, Frage oder auf Freigabe wartender Plan | Wartet |
| Ende der Antwort | Feiern |
| Datei gespeichert oder Schritt abgeschlossen | Sprung |
| Letzter Planschritt abgeschlossen | Großer Jubel |
| Fehler | Unbeholfene Bewegung |

Der Jubel zeigt ein empfangenes Ereignis an; er bestätigt weder die Arbeitsqualität noch das Bestehen von Tests.

Klicken Sie auf die Schildkröte, damit sie tanzt. Die kleine Pause-Schaltfläche speichert Ihre Animationseinstellung im Browser. Die Systemeinstellung für reduzierte Bewegungen hat Vorrang. Animationen werden angehalten, wenn die Seite oder das Maskottchen verborgen ist.

<a id="déclencher-une-réaction-depuis-le-code"></a>

## Auslösen einer Reaktion aus Code

```ts
import { mascot } from './mascot/store.ts';

mascot.react('file-saved'); // Réaction globale temporaire.
mascot.react('text-edit', conversationId); // Une conversation seulement.
```

Folgende Maßnahmen stehen zur Verfügung: `text-edit`, `file-opened`, `file-changed`, `file-saved`, `step-completed`, `plan-completed`, `play` und `error`. Normalisierte Agentenereignisse speisen automatisch `onAgentEvents`. Eine neue Antwort beendet die vorherige Reaktion in derselben Konversation.

Anfragen gehen durch `src/mascot/requests.ts` : Die Aktivitätsanimation bleibt sichtbar, bis das zugrunde liegende Promise erfolgreich endet oder fehlschlägt. Gleichzeitige Vorgänge haben unabhängige IDs. Lesevorgänge im Hintergrund (`git.status`, `git.overview`, periodisch erneut eingelesene Dateien, Einstellungen usw.) bleiben ohne Animation.

Um eine andere asynchrone Operation zu verknüpfen:

```ts
const finish = mascot.begin(
  { animation: 'working', label: 'Traitement en cours…' },
  { animation: 'success', label: 'Traitement terminé' },
);
try {
  await operation();
  finish('success');
} catch (error) {
  finish('error');
  throw error;
}
```

`getOverview(conversationId)` wählt den globalen Zustand des Maskottchens aus: Warten auf eine AI, Fehler, laufender Vorgang, vorübergehende Reaktion und Aktivität des AI. Ein Projektwechsel beendet Reaktionen und ignoriert verspätete Antworten des vorherigen Projekts. Freie Terminalbefehle werden nicht anhand ihres Texts interpretiert; bekannte Befehle stammen aus Git-Aktionen und Agentenwerkzeugen.

Die Registrierung `src/mascot/animations.ts` definiert Sprite-Sheet, Posen, Bildrate und Reaktionsdauer. Die Komponente `TurtleMascot` akzeptiert optional eine `agentId` , und die Variante `compact` für die Navigationsleiste.

<a id="missions-et-mcp"></a>

## Missionen und MCP

Anrufe MCP Missionsaufrufe lösen bestehende Reaktionen aus: `mission.ensure` und `mission.status` lösen Nachdenken aus, `mission.send` und `mission.results` schriftlich, `mission.interrupt` Warten und `mission.propose_integration` einen großen Jubel. Fehler, Berechtigungsanfragen, Einstellungen und reduzierte Bewegung werden weiterhin berücksichtigt. Eine Reaktion auf einen Aufruf belegt keine erfolgreiche Integration; siehe den [Missionsleitfaden](missions.md).

<a id="images"></a>

## Bilder

Die 33 im Verzeichnis bereitgestellten PNG-Dateien `turtle` enthalten acht verschiedene Sprite-Sheets. Sie werden unverändert nach `public/mascot/turtle`kopiert und erhalten beschreibende Namen. `manifest.json` ordnet jedes Original seinem Sprite-Sheet zu und behält seine SHA-256-Prüfsumme Gleiche Kopien teilen sich die gleiche Datei.

Der cyanfarbene Hintergrund wird im Arbeitsspeicher transparent gemacht. Posen werden einmal pro Sprite-Sheet extrahiert und vorbereitet und dann konversationsübergreifend verwendet. Das Rendering erfolgt über ein Canvas und löst weder für jedes Bild noch für jedes Antwortfragment ein erneutes React-Rendering aus. Die Animation folgt dem Anzeigetakt, begrenzt auf 30 Bilder pro Sekunde, mit kurzer Überblendung zwischen den Posen.
