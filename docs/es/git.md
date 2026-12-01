[English](../en/git.md) · [Français](../fr/git.md) · [Español](git.md) · [Português (Brasil)](../pt-BR/git.md) · [Deutsch](../de/git.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="gérer-git-dans-galeata"></a>

# Gestion Git in Galeata

Haga clic en el nombre branch **inferior izquierdo** para abrir el selector rápido. Busca un branch, utilice las flechas para activar, o seleccionarlo y utilizar su botón de activación. Favoritos y branches recientes son prioridades y se mantienen por proyecto. « Gérer les branches et les stash » Abre el gerente completo. La página Git conserva el acceso al administrador.

<a id="branches-et-fusion"></a>

## Ramas y fusión

- La lista separa la branches local y remota. El filtro permite encontrar un branch por su nombre.
- **`Activer`** cambios branch común. Para un branch distante, Galeata reutilizar su branch monitoreo local o crearlo. Uno branch usado en otro worktree No se puede activar aquí.
- **`Créer et activer`** crea un branch desde la posición actual y cambiar.
- **`Fusionner`** abre una comparación con una fuente local o remota y un destino local de elección. La visión general enumera los commits integrar (primero 100 mostrados), archivos y cambios de fuente del antepasado común; No predice conflictos. La fusión se convierte en el destino elegido y se queda allí. Requiere un árbol de trabajo limpio y pestañas guardadas. Uno branch ocupado por otro worktree no puede servir como destino. Si una referencia ha cambiado desde la vista previa, actualice la comparación antes de confirmar.

Git conserva su protección contra el aplastamiento de las modificaciones locales. Galeata pide guardar o cerrar las pestañas modificadas antes de una operación que cambie los archivos. Los archivos abiertos se leen después de la operación; un cambio introducido durante la operación se mantiene e informa como externo.

<a id="résoudre-les-conflits"></a>

## Solución de conflictos

Tab **`Conflits`** lista los archivos a ser resueltos y siguen siendo accesibles « Suivre la résolution »Un conflicto se fusiona abre esta pestaña automáticamente.

Haga clic en un archivo para abrir tres paneles: destino, resultado editable, fuente. Los nombres de branches se muestran cuando están disponibles. El ancestro común es consultado por separado. En una ventana estrecha, un selector selecciona la versión mostrada junto al resultado.

Uso « Conflit précédent » y « Conflit suivant », luego elegir un bloque de destino, fuente o ambos bloques. También puede editar libremente el resultado. « Enregistrer et marquer résolu » escribe y luego indexa el archivo; permanece desactivado mientras permanezcan los marcadores de conflictos. Una modificación externa del archivo o su conflicto bloquea la escritura: cerrar y reabrir el editor para volver del estado actual.

Los botones de versión completa reemplazan el archivo completo después de la confirmación; también permiten aceptar una eliminación. Los archivos binarios y no UTF-8 sólo ofrecen estas opciones completas, preservando sus bytes. Los enlaces simbólicos, submódulos y archivos que exceden los límites de lectura requieren una herramienta adecuada y luego indexación manual. Los conflictos de renombre se tratan de acuerdo con los caminos no utilizados planteados por Git.

« Terminer la fusion » está disponible una vez que se indicen los conflictos. « Annuler la fusion » vuelve al estado anterior; la confirmación impide la terminación de las correcciones a esta fusión. Conflictos resultantes de stash no se presentan como una fusión cancelable. Los cambios no registrados en el resultado requieren confirmación antes de cerrar el editor.

<a id="mettre-des-modifications-de-côté"></a>

## Guardar los cambios

Tab **`Stash`** propone un mensaje opcional. « Créer le stash » deja de lado los cambios rastreados y archivos no rastreados, sin incluir archivos ignorados por Git.

Después de haber activado el branch elegir:

- **`Appliquer et conserver`** : restaura los archivos y mantiene los stash.
- **`Restaurer et retirer (pop)`** : restaura archivos y luego elimina los stash si la operación tiene éxito. Git guarda el stash en caso de conflicto.

La restauración también restaura los cambios indexados. El identificador de contenido se reverifica en el momento de la acción para evitar restaurar otro stash si la lista ha cambiado en un terminal.

<a id="synchroniser"></a>

## Sincronizar

- **`Récupérer (fetch)`** actualiza las referencias de todos repositories Remoto, sin cambiar archivos de trabajo.
- **`Mettre à jour (pull)`** adelante branch de su seguimiento remoto, sólo si un fast-forward es posible. Queda por abordar explícitamente una divergencia.
- **`Publier (push)`** Enviar commits. Para el primero push, elegir el repository remoto « Branches et stash » : el seguimiento remoto se configura.

Manager muestra seguimiento remoto y números de commits publicar y recuperar. Estos números reflejan referencias conocidas localmente; fetch actualizarlos.

La vista previa del navegador simula estas acciones en sus ejemplos de memoria. Nunca accede repository Local. Los comandos reales requieren aplicación de escritorio.
