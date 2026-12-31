[English](../en/mascot.md) · [Français](../fr/mascot.md) · [Español](../es/mascot.md) · [Português (Brasil)](../pt-BR/mascot.md) · [Deutsch](mascot.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="mascotte-tortue"></a>

# Schildkrötenmaskottchen

Die Schildkröte erscheint klein an der Unterseite der Navigationsleiste, anstelle des alten persönlichen Raumes. Es bleibt auf jeder Seite sichtbar und folgt den tatsächlichen Aktionen der Anwendung. Eine Genehmigung, Frage oder ein Plan, der validiert werden soll, bleibt eine Priorität, auch in einem anderen Gespräch. Sein Zustand ist auf dem Überflug und für die Bildschirmleser verfügbar, ohne Formulierung unter dem Charakter. Die Ereignisse von Claude Code und Codex bleiben berücksichtigt, wenn die Befehle im Modus ausgeblendet werden « Texte uniquement ».

| Veranstaltung | Animation |
| --- | --- |
| Ruhezeit | Augen um sie herum |
| Reflektieren oder Starten des Agenten | Reflexion |
| Antwort oder Änderung des Textes | Schreiben |
| Schreiben einer Datei durch theAI | Schreiben |
| Dateien abspielen oder nach lAI suchen | Reflexion |
| Ausführung eines Tools | Breakdance |
| Git-Kommando im Gangefetch, pull, push, commit, branch, Fusion, stash, Index ... | Breakdance bis zum Ende der Anfrage |
| Mittelbindung, push Erfolgreiche Fusion | Große Feier |
| Weitere erfolgreiche Git-Aktion | Sprung |
| Erstellen, Umbenennen, Löschen oder Speichern einer Datei | Schreiben und Springen |
| Öffnen einer Datei oder Ende einer Suche | Augen um sie herum |
| Durchsuchen Sie das Projekt oder öffnen Sie einen Vergleicher | Reflexion |
| Verifizierung begann seit Galeata | Breakdance und dann Feier oder Fehlverhalten je nach Ergebnis |
| Öffnen des Terminals | Breakdance und Feiern |
| Genehmigung, Frage oder Plan zur Validierung | Erwartung |
| Ende der Antwort | Feiern |
| Datei gespeichert oder Schritt abgeschlossen | Sprung |
| Abschlussphase des Plans | Große Feier |
| Fehler | Adresse |

Eine Feier spiegelt eine erhaltene Veranstaltung wider; sie bescheinigt nicht die Qualität der Arbeit oder den Erfolg der Tests.

Ein Klick auf die Schildkröte lässt sie tanzen. Der kleine Pause-Button merkt sich die Animationsauswahl im Browser. Das Einstellen des Animationsreduktionssystems hat Priorität. Animationen hören auf, wenn die Seite oder das Maskottchen ausgeblendet ist.

<a id="déclencher-une-réaction-depuis-le-code"></a>

## Auslösen einer Reaktion aus Code

```ts
import { mascot } from './mascot/store.ts';

mascot.react('file-saved'); // Réaction globale temporaire.
mascot.react('text-edit', conversationId); // Une conversation seulement.
```

Folgende Maßnahmen stehen zur Verfügung: `text-edit`, `file-opened`, `file-changed`, `file-saved`, `step-completed`, `plan-completed`, `play` und `error`Standardisierte Ereignisse von Agenten werden automatisch gefüttert `onAgentEvents`Eine neue Antwort hebt die vorherige Reaktion dieses Gesprächs ab.

Anfragen gehen durch `src/mascot/requests.ts` Die Aktivitätsanimation bleibt bis zur Auflösung oder Ablehnung des wahren Versprechens angezeigt. Wettbewerbsfähige Transaktionen haben unabhängige Identifikatoren. Hintergrundwerte ()`git.status`, `git.overview`, Dateien regelmäßig überprüft, Präferenzen ... schweigen.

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

`getOverview(conversationId)` wählt den Zustand des globalen Maskottchens aus: Warten auf ein AI, Fehler, laufender Betrieb, temporäre Reaktion und Aktivität AIDie Projektänderung hebt die Reaktionen auf und ignoriert die späten Reaktionen des alten Projekts. Befehle, die frei in einem Terminal eingegeben werden, werden nicht aus seinem Text erraten; bekannte Befehle stammen aus Git-Aktionen und Agenten-Tools.

Das Register `src/mascot/animations.ts` definiert das Board, Posen, Rate und Dauer der Reaktionen. Die Komponente `TurtleMascot` akzeptieren a `agentId` und eine Alternative `compact` für die Navigationsleiste.

<a id="missions-et-mcp"></a>

## Missionen und MCP

Anrufe MCP bestehende Reaktionen: `mission.ensure` und `mission.status` die Reflexion auslösen, `mission.send` und `mission.results` schriftlich, `mission.interrupt` Warten und `mission.propose_integration` Die große Feier. Fehler, Berechtigungen, Präferenzen und Reduktionen von Animationen bleiben dabei berücksichtigt. Eine Antwort auf einen Anruf beweist keine erfolgreiche Integration; siehe [Missionsführer](missions.md).

<a id="images"></a>

## Bilder

Die 33 PNGs in der Datei `turtle` Es gibt acht verschiedene Boards. Sie werden ohne Änderung kopiert in `public/mascot/turtle`Unter expliziten Namen. `manifest.json` kombiniert jedes Original mit seinem Board und behält seine eigenen SHA-256 checksum Gleiche Kopien teilen sich die gleiche Datei.

Der Cyan-Hintergrund wird im Gedächtnis transparent gemacht. Die Posen werden einmal pro Brett getrennt und vorbereitet und dann zwischen den Gesprächen geteilt. Das Rendering verwendet eine Canvas und bewirkt nicht, dass React zu jedem Bild oder Fragment der Antwort zurückgegeben wird. Die Animation folgt der Uhr des Bildschirms, mit einer begrenzten Wiedergabe von 30 Bildern pro Sekunde und einer kurzen Schmelze zwischen den Posen, um die Bewegungen zu erweichen.
