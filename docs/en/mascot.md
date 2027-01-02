[English](mascot.md) · [Français](../fr/mascot.md) · [Español](../es/mascot.md) · [Português (Brasil)](../pt-BR/mascot.md) · [Deutsch](../de/mascot.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="mascotte-tortue"></a>

# Turtle mascot

The turtle appears at the bottom of the navigation bar in place of the old personal area. It stays visible on every page and responds to actual application activity. A permission request, question or plan awaiting approval takes priority, even in another conversation. Its status is available on hover and to screen readers, without a label below the character. Events from Claude Code and Codex are still reflected when commands are hidden in « Texte uniquement ».

| Event | Animation |
| --- | --- |
| Rest | Looks around |
| Agent thinking or starting up | Thinking |
| Reply or text edit | Writing |
| File written by the AI | Writing |
| File read or search by the AI | Thinking |
| Tool execution | Breakdance |
| Git command in progress (fetch, pull, push, commit, branch, merge, stash, index...) | Breakdance until the request completes |
| Commit, push or merge succeeds | Big celebration |
| Other successful Git action | Jump |
| Creating, renaming, deleting or saving a file | Writing, then a jump |
| File opened or search completed | Looks around |
| Project search or diff viewer opened | Thinking |
| Check started from Galeata | Breakdance, then celebration or clumsy move depending on the result |
| Opening the terminal | Breakdance then celebration |
| Permission request, question or plan awaiting approval | Waiting |
| End of reply | Celebration |
| File saved or step completed | Jump |
| Final plan step completed | Big celebration |
| Error | Clumsy move |

A celebration reflects a received event; it does not certify the quality of the work or that tests passed.

Click the turtle to make it dance. The small pause button remembers your animation setting in the browser. The system's reduced-motion preference takes priority. Animations stop when the page or mascot is hidden.

<a id="déclencher-une-réaction-depuis-le-code"></a>

## Trigger a reaction from code

```ts
import { mascot } from './mascot/store.ts';

mascot.react('file-saved'); // Réaction globale temporaire.
mascot.react('text-edit', conversationId); // Une conversation seulement.
```

The actions available are: `text-edit`, `file-opened`, `file-changed`, `file-saved`, `step-completed`, `plan-completed`, `play` and `error`. Normalized agent events automatically feed `onAgentEvents`. A new reply cancels the previous reaction in that conversation.

Requests go through `src/mascot/requests.ts` : the activity animation stays visible until the actual promise resolves or rejects. Concurrent operations have independent IDs. Background reads (`git.status`, `git.overview`, periodically reread files, preferences…) remain silent.

To link another asynchronous operation:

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

`getOverview(conversationId)` selects the global mascot state: waiting for a AI, error, ongoing operation, temporary reaction and activity of the AI. Switching projects cancels reactions and ignores late responses from the previous project. Free-form terminal commands are not inferred from their text; known commands come from Git actions and agent tools.

The registry `src/mascot/animations.ts` defines the sprite sheet, poses, frame rate and reaction duration. The component `TurtleMascot` accepts an `agentId` optionally, and the variant `compact` for the navigation bar.

<a id="missions-et-mcp"></a>

## Missions and MCP

Calls MCP mission calls trigger existing reactions: `mission.ensure` and `mission.status` trigger thinking, `mission.send` and `mission.results` writing, `mission.interrupt` waiting and `mission.propose_integration` a big celebration. Errors, permission requests, preferences and reduced-motion settings are still respected. A reaction to a call does not prove successful integration; see the [mission guide](missions.md).

<a id="images"></a>

## Images

The 33 PNG files supplied in the folder `turtle` contain eight distinct sprite sheets. They are copied unchanged to `public/mascot/turtle`, under descriptive names. `manifest.json` maps each original to its sprite sheet and retains its SHA-256 checksum ; identical copies share the same file.

The cyan background is made transparent in memory. Poses are extracted and prepared once per sprite sheet, then shared across conversations. Rendering uses a canvas and does not trigger a React re-render for every frame or reply fragment. Animation follows the display clock, capped at 30 frames per second, with a short crossfade between poses.
