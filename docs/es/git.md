[English](../en/git.md) · [Français](../fr/git.md) · [Español](git.md) · [Português (Brasil)](../pt-BR/git.md) · [Deutsch](../de/git.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="gérer-git-dans-galeata"></a>

# Gestion Git in Galeata

Haga clic en el nombre branch **inferior izquierdo** para abrir « Branches et stash »Desde cualquier página. La página Git ofrece el mismo acceso por encima de la sinopsis y la comparación.

<a id="branches-et-fusion"></a>

## Ramas y fusión

- La lista separa la branches local y remota. El filtro permite encontrar un branch por su nombre.
- **`Activer`** cambios branch común. Para un branch distante, Galeata reutilizar su branch monitoreo local o crearlo. Uno branch usado en otro worktree No se puede activar aquí.
- **`Créer et activer`** crea un branch desde la posición actual y cambiar.
- **`Fusionner`** integraciones branch seleccionado en branch activo. La confirmación muestra explícitamente la fuente y el destino. Para cambiar de destino, primero activa esto branch.

Git conserva su protección contra el aplastamiento de las modificaciones locales. Galeata pide guardar o cerrar las pestañas modificadas antes de una operación que cambie los archivos. Los archivos abiertos se leen después de la operación; un cambio introducido durante la operación se mantiene e informa como externo.

En caso de conflicto, abrir los archivos pertinentes, corregirlos e indexarlos. « Terminer la fusion » está disponible una vez que se indicen los conflictos. « Annuler la fusion » vuelve al estado anterior; la confirmación impide la terminación de las correcciones a esta fusión. Conflictos resultantes de stash no se presentan como una fusión cancelable.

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
