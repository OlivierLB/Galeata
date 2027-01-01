[English](../en/mascot.md) · [Français](../fr/mascot.md) · [Español](mascot.md) · [Português (Brasil)](../pt-BR/mascot.md) · [Deutsch](../de/mascot.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="mascotte-tortue"></a>

# Mascotas de tortuga

La tortuga aparece pequeña en la parte inferior de la barra de navegación, en lugar del antiguo espacio personal. Sigue siendo visible en cada página y sigue las acciones reales de la aplicación. Una autorización, pregunta o plan para ser validada sigue siendo una prioridad, incluso en otra conversación. Su condición está disponible en la escala de vuelo y para los lectores de pantalla, sin palabras bajo el carácter. Los acontecimientos de Claude Code y Codex se toman en cuenta cuando los comandos se ocultan en modo « Texte uniquement ».

| Evento | Animación |
| --- | --- |
| Descanso | Ojos alrededor de ella |
| Reflejar o comenzar el agente | Reflexión |
| Respuesta o cambio de texto | Escritura |
| Escribir un archivo por la AIAI | Escritura |
| Reproducir archivos o buscar por lAI | Reflexión |
| Ejecución de una herramienta | Breakdance |
| Dirigir el comando en progreso (fetch, pull, push, commit, branch, fusión, stash, índice ...) | Breakdance until the end of the request |
| Commit, push fusión exitosa | Gran celebración |
| Otras acciones exitosas de Git | Salto |
| Crear, renombrar, borrar o guardar un archivo | Escribir luego saltar |
| Abrir un archivo o final de una búsqueda | Ojos alrededor de ella |
| Buscar el proyecto o abrir una comparación | Reflexión |
| La verificación comenzó desde entonces Galeata | Breakdance y luego celebración o mala conducta dependiendo del resultado |
| Apertura del terminal | Breakdance then celebration |
| Autorización, pregunta o plan a validar | Expectativa |
| Fin de la respuesta | Celebración |
| Archivo guardado o paso completado | Salto |
| Etapa final del plan finalizado | Gran celebración |
| Error | Maladdress |

Una celebración refleja un evento recibido; no certifica la calidad del trabajo o el éxito de las pruebas.

Hacer clic en la tortuga la hace bailar. El pequeño botón de pausa memoriza la opción de animación en el navegador. Establecer sistema de reducción de animación es una prioridad. Las animaciones se detienen cuando la página o la mascota está oculta.

<a id="déclencher-une-réaction-depuis-le-code"></a>

## Intente una reacción del código

```ts
import { mascot } from './mascot/store.ts';

mascot.react('file-saved'); // Réaction globale temporaire.
mascot.react('text-edit', conversationId); // Une conversation seulement.
```

Las acciones disponibles son: `text-edit`, `file-opened`, `file-changed`, `file-saved`, `step-completed`, `plan-completed`, `play` y `error`. Eventos estandarizados de agentes alimentados automáticamente `onAgentEvents`Una nueva respuesta cancela la reacción anterior de esta conversación.

Solicitudes `src/mascot/requests.ts` La animación de la actividad permanece mostrada hasta la resolución o rechazo de la verdadera promesa. Las transacciones competitivas tienen identificadores independientes. Lecturas de fondo (`git.status`, `git.overview`, los archivos revisados periódicamente, las preferencias... permanecen en silencio.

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

`getOverview(conversationId)` selecciona el estado de la mascota global: esperando una AI, error, operación en curso, reacción temporal y actividad AI. El cambio del proyecto cancela las reacciones e ignora las respuestas tardías del antiguo proyecto. Los comandos escritos libremente en un terminal no se adivinan de su texto; los comandos conocidos provienen de acciones Git y herramientas de agente.

El registro `src/mascot/animations.ts` define el tablero, poses, tasa y duración de las reacciones. El componente `TurtleMascot` aceptar un `agentId` y una alternativa `compact` para la barra de navegación.

<a id="missions-et-mcp"></a>

## Misiones y MCP

Llamadas MCP las reacciones existentes: `mission.ensure` y `mission.status` desencadenar la reflexión, `mission.send` y `mission.results` escribiendo, `mission.interrupt` esperando y `mission.propose_integration` la gran celebración. Se siguen teniendo en cuenta errores, autorizaciones, preferencias y reducción de animaciones. Una respuesta a una llamada no demuestra una integración exitosa; véase [Guía de misión](missions.md).

<a id="images"></a>

## Imágenes

Los 33 PNG proporcionados en el archivo `turtle` contienen ocho tablas distintas. Son copiados sin modificación en `public/mascot/turtle`bajo nombres explícitos. `manifest.json` combina cada original con su tablero y conserva su propio SHA-256 checksum ; copias idénticas comparten el mismo archivo.

El fondo cian se hace transparente en la memoria. Las poses están separadas y preparadas una vez por junta, luego compartidas entre conversaciones. El renderizado utiliza un lienzo y no hace que React sea devuelto a cada imagen o fragmento de respuesta. La animación sigue el reloj de la pantalla, con un renderizado limitado de 30 imágenes por segundo y un corto derretimiento entre las poses para suavizar los movimientos.
