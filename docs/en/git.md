[English](git.md) · [Français](../fr/git.md) · [Español](../es/git.md) · [Português (Brasil)](../pt-BR/git.md) · [Deutsch](../de/git.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="gérer-git-dans-galeata"></a>

# Manage Git in Galeata

Click on the name branch **bottom left** to open the quick selector. Look for a branch, use the arrows then enter to activate, or select it and use its activation button. Favorites and branches recent are priorities and retained by project. « Gérer les branches et les stash » Open the complete manager. The Git page retains access to the manager.

<a id="branches-et-fusion"></a>

## Branches and merging

- The list separates the branches local and remote. The filter allows to find a branch by his name.
- **`Activer`** changes the branch common. For a branch distant, Galeata reuse its branch local monitoring or create it. One branch used in another worktree Can't be activated here.
- **`Créer et activer`** creates a branch from the current position and switch over.
- **`Fusionner`** opens a comparison with a local or remote source and a local destination of choice. The overview lists the commits integrate (first 100 displayed), files and diff of source changes from common ancestor; He doesn't predict conflicts. The fusion turns to the chosen destination and stays there. It requires a clean work tree and saved tabs. One branch occupied by another worktree cannot serve as a destination. If a reference has changed since the preview, update the comparison before confirming.

Git retains its protection against crushing of local modifications. Galeata asks to save or close the modified tabs before an operation that changes the files. Open files are read after operation; a change entered during the operation is kept and reported as external.

<a id="résoudre-les-conflits"></a>

## Solving conflicts

Tab **`Conflits`** list the files to be solved and remain accessible from « Suivre la résolution ». A conflict merge opens this tab automatically.

Click on a file to open three panels: destination, editable result, source. The names of branches are displayed when available. Common ancestor is consulted separately. On a narrow window, a selector selects the version displayed next to the result.

Use « Conflit précédent » and « Conflit suivant », then choose a block of destination, source or both blocks. You can also freely edit the result. « Enregistrer et marquer résolu » writes and then indexes the file; it remains deactivated as long as conflict markers remain. An external modification of the file or its conflict blocks writing: close and reopen the editor to get back from the current state.

Full version buttons replace the entire file after confirmation; they also allow to accept a deletion. The binary files and not UTF-8 only offer these complete choices, preserving their bytes. Symbolic links, submodules and files exceeding the reading limits require a suitable tool and then manual indexing. Renaming conflicts are dealt with according to the unfused paths raised by Git.

« Terminer la fusion » is available once conflicts are indexed. « Annuler la fusion » returns to the previous state; confirmation prevents the termination of the corrections to this merger. Conflicts arising from stash are not presented as a cancelable merger. Unrecorded changes to the result require confirmation before closing the editor.

<a id="mettre-des-modifications-de-côté"></a>

## Set changes aside

Tab **`Stash`** proposes an optional message. « Créer le stash » sets aside the tracked changes and untracked files, without including files ignored by Git.

After having activated the branch choose:

- **`Appliquer et conserver`** : restores the files and keeps the stash.
- **`Restaurer et retirer (pop)`** : restores files and then removes the stash if the operation succeeds. Git keeps the stash in case of conflict.

Restoration also restores indexed changes. Content identifier is reverified at the time of action to avoid restoring another stash if the list has changed in a terminal.

<a id="synchroniser"></a>

## Synchronize

- **`Récupérer (fetch)`** updates the references of all repositories Remote, without changing working files.
- **`Mettre à jour (pull)`** forward the branch from its remote tracking, only if a fast-forward is possible. A divergence remains to be addressed explicitly.
- **`Publier (push)`** send commits. For the first push, choose the repository remote in « Branches et stash » : the remote tracking is then configured.

Manager displays remote tracking and numbers of commits to publish and recover. These numbers reflect locally known references; fetch update them.

The browser preview simulates these actions on its memory examples. He never accesses repository Local. Actual commands require desktop application.
