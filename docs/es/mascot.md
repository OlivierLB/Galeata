[English](../en/mascot.md) · [Français](../fr/mascot.md) · [Español](mascot.md) · [Português (Brasil)](../pt-BR/mascot.md) · [Deutsch](../de/mascot.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="mascotte-tortue"></a>

# Mascotas de tortuga

La tortuga aparece en la parte inferior de la barra de navegación, en el lugar del antiguo espacio personal. Permanece visible en todas las páginas y responde a la actividad real de la aplicación. Una solicitud de permiso, una pregunta o un plan pendiente de aprobación tiene prioridad, incluso en otra conversación. Su estado está disponible al pasar el cursor y para los lectores de pantalla, sin una etiqueta bajo el personaje. Los eventos de Claude Code y Codex se siguen teniendo en cuenta cuando los comandos se ocultan en « Texte uniquement ».

| Evento | Animación |
| --- | --- |
| Descanso | Mira a su alrededor |
| Agente pensando o iniciándose | Reflexión |
| Respuesta o edición de texto | Escritura |
| Archivo escrito por el AI | Escritura |
| Lectura de archivo o búsqueda por parte del AI | Reflexión |
| Ejecución de una herramienta | Breakdance |
| Dirigir el comando en progreso (fetch, pull, push, commit, branch, fusión, stash, índice ...) | Breakdance hasta que finalice la solicitud |
| Commit, push o fusión correctos | Gran celebración |
| Otras acciones exitosas de Git | Salto |
| Crear, renombrar, borrar o guardar un archivo | Escritura y luego un salto |
| Apertura de archivo o finalización de búsqueda | Mira a su alrededor |
| Búsqueda en el proyecto o apertura del comparador | Reflexión |
| Comprobación iniciada desde Galeata | Breakdance y después celebración o movimiento torpe según el resultado |
| Apertura del terminal | Breakdance then celebration |
| Solicitud de permiso, pregunta o plan pendiente de aprobación | Espera |
| Fin de la respuesta | Celebración |
| Archivo guardado o paso completado | Salto |
| Último paso del plan completado | Gran celebración |
| Error | Movimiento torpe |

Una celebración refleja un evento recibido; no certifica la calidad del trabajo ni que las pruebas hayan sido superadas.

Haz clic en la tortuga para que baile. El pequeño botón de pausa recuerda tu ajuste de animación en el navegador. La preferencia del sistema para reducir el movimiento tiene prioridad. Las animaciones se detienen cuando la página o la mascota están ocultas.

<a id="déclencher-une-réaction-depuis-le-code"></a>

## Intente una reacción del código

```ts
import { mascot } from './mascot/store.ts';

mascot.react('file-saved'); // Réaction globale temporaire.
mascot.react('text-edit', conversationId); // Une conversation seulement.
```

Las acciones disponibles son: `text-edit`, `file-opened`, `file-changed`, `file-saved`, `step-completed`, `plan-completed`, `play` y `error`. Los eventos normalizados de los agentes alimentan automáticamente `onAgentEvents`. Una nueva respuesta cancela la reacción anterior en esa conversación.

Solicitudes `src/mascot/requests.ts` : la animación de actividad permanece visible hasta que se resuelve o rechaza la promesa real. Las operaciones simultáneas tienen identificadores independientes. Las lecturas en segundo plano (`git.status`, `git.overview`, archivos releídos periódicamente, preferencias…) permanecen silenciosas.

Para vincular otra operación asincrónica:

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

`getOverview(conversationId)` selecciona el estado global de la mascota: espera de una AI, error, operación en curso, reacción temporal y actividad de la AI. Cambiar de proyecto cancela las reacciones e ignora las respuestas tardías del proyecto anterior. Los comandos escritos libremente en un terminal no se deducen de su texto; los comandos conocidos proceden de las acciones Git y las herramientas de los agentes.

El registro `src/mascot/animations.ts` define la hoja de sprites, las poses, la cadencia y la duración de las reacciones. El componente `TurtleMascot` acepta un `agentId` opcionalmente, y la variante `compact` para la barra de navegación.

<a id="missions-et-mcp"></a>

## Misiones y MCP

Llamadas MCP de misión activan las reacciones existentes: `mission.ensure` y `mission.status` activan la reflexión, `mission.send` y `mission.results` escribiendo, `mission.interrupt` esperando y `mission.propose_integration` una gran celebración. Se siguen teniendo en cuenta errores, solicitudes de permiso, preferencias y ajustes de reducción de movimiento. Una reacción a una llamada no demuestra que la integración se haya completado correctamente; consulta la [guía de misiones](missions.md).

<a id="images"></a>

## Imágenes

Los 33 archivos PNG proporcionados en la carpeta `turtle` contienen ocho hojas de sprites distintas. Se copian sin modificaciones en `public/mascot/turtle`, con nombres descriptivos. `manifest.json` asocia cada original con su hoja de sprites y conserva su suma de verificación SHA-256 ; copias idénticas comparten el mismo archivo.

El fondo cian se hace transparente en memoria. Las poses se extraen y preparan una vez por hoja de sprites, y después se comparten entre conversaciones. El renderizado usa un canvas y no provoca un nuevo renderizado de React en cada fotograma o fragmento de respuesta. La animación sigue el reloj de la pantalla, se limita a 30 fotogramas por segundo y usa una breve transición entre poses para suavizar los movimientos.
