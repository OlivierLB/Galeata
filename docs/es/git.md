[English](../en/git.md) · [Français](../fr/git.md) · [Español](git.md) · [Português (Brasil)](../pt-BR/git.md) · [Deutsch](../de/git.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="gérer-git-dans-galeata"></a>

# Gestion Git in Galeata

Haz clic en el nombre de la branch **en la esquina inferior izquierda** para abrir el selector rápido. Busca un branch, utiliza las flechas e Intro para cambiar a ella, o selecciónala y utiliza su botón de activación. Las favoritas y las branches recientes tienen prioridad y se conservan por proyecto. « Gérer les branches et les stash » abre el administrador completo. La página Git conserva los enlaces al administrador.

<a id="branches-et-fusion"></a>

## Ramas y fusión

- La lista separa la branches en grupos locales y remotos. Utiliza el filtro para buscar una branch por nombre.
- **`Activer`** cambios branch actualmente activa. Para una branch en un remoto, Galeata reutiliza su branch de seguimiento local o crea una. Una branch activa en otro worktree no puede activarse aquí.
- **`Créer et activer`** crea un branch desde la posición actual y cambia a ella.
- **`Fusionner`** abre una comparación con un origen local o remoto y el destino local elegido. La vista previa enumera los commits que se integrarán (muestra los primeros 100), los archivos y las diferencias de los cambios del origen desde el ancestro común. No predice conflictos. La fusión cambia al destino seleccionado y permanece allí. Requiere un árbol de trabajo limpio y pestañas guardadas. Una branch activa en otro worktree no puede utilizarse como destino. Si una referencia cambia tras la vista previa, actualiza la comparación antes de confirmar.

Git mantiene sus protecciones contra la sobrescritura de cambios locales. Galeata te pide que guardes o cierres las pestañas modificadas antes de realizar operaciones que cambien archivos. Después vuelve a leer los archivos abiertos. Las ediciones realizadas durante la operación se conservan y se notifican como cambios externos.

<a id="résoudre-les-conflits"></a>

## Resolución de conflictos

El **`Conflits`** enumera los archivos con conflictos por resolver y sigue accesible desde « Suivre la résolution ». Una fusión con conflictos abre esta pestaña automáticamente.

Haga clic en un archivo para abrir tres paneles: destino, resultado editable, fuente. Los nombres de branches se muestran cuando están disponibles. El ancestro común puede consultarse por separado. En una ventana estrecha, un selector permite elegir qué versión se muestra junto al resultado.

Uso « Conflit précédent » y « Conflit suivant », luego elige el bloque de destino, el bloque de origen o ambos. También puedes editar el resultado libremente. « Enregistrer et marquer résolu » escribe el archivo y prepara sus cambios. Permanece desactivado mientras haya marcadores de conflicto. Los cambios externos al archivo o al conflicto impiden escribir. Cierra y vuelve a abrir el editor para utilizar el estado actual.

Los botones de versión completa sustituyen todo el archivo tras una confirmación; también permiten aceptar una eliminación. Los archivos binarios y los que no usan UTF-8 solo ofrecen estas opciones de versión completa, preservando sus bytes. Los enlaces simbólicos, submódulos y archivos que exceden los límites de lectura requieren una herramienta adecuada y staging manual. Los conflictos de cambio de nombre se gestionan según las rutas sin fusionar que indica Git.

« Terminer la fusion » está disponible después de preparar las resoluciones de los conflictos. « Annuler la fusion » vuelve al estado anterior. Una confirmación advierte que se descartarán las resoluciones de fusión. Los conflictos de un stash no se presentan como una fusión que pueda abortarse. Los cambios no guardados en el resultado requieren confirmación antes de cerrar el editor.

<a id="mettre-des-modifications-de-côté"></a>

## Guardar cambios temporalmente

El **`Stash`** ofrece un mensaje opcional. « Créer le stash » deja de lado los cambios rastreados y archivos no rastreados, sin incluir archivos ignorados por Git.

Después de haber activado el branch que quieras, elige:

- **`Appliquer et conserver`** : restaura los archivos y mantiene los stash.
- **`Restaurer et retirer (pop)`** : restaura archivos y elimina los stash si la operación tiene éxito. Git guarda el stash en caso de conflicto.

La restauración también recupera los cambios preparados. El identificador de contenido se vuelve a comprobar al ejecutar la acción para evitar restaurar otro stash si la lista ha cambiado en un terminal.

<a id="synchroniser"></a>

## Sincronizar

- **`Récupérer (fetch)`** actualiza las referencias de todos repositorios configurados como remotos, sin modificar los archivos de trabajo.
- **`Mettre à jour (pull)`** avanza la branch desde su branch de seguimiento remoto, solo si es posible un fast-forward . Las divergencias deben resolverse explícitamente.
- **`Publier (push)`** envía la commits. Para el primero push, elegir el repositorio para utilizarlo como remoto en « Branches et stash » : entonces se configura la branch de seguimiento remoto.

El administrador muestra el seguimiento remoto y el número de commits a push y recuperar. Estos recuentos reflejan las referencias conocidas localmente; fetch las actualiza.

La vista previa en el navegador simula estas acciones con ejemplos en memoria. Nunca accede al repositorio en tu equipo. Los comandos reales requieren la aplicación de escritorio.
