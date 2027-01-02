[English](git.md) · [Français](../fr/git.md) · [Español](../es/git.md) · [Português (Brasil)](../pt-BR/git.md) · [Deutsch](../de/git.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="gérer-git-dans-galeata"></a>

# Manage Git in Galeata

Click the name of the branch **at the bottom left** to open the quick selector. Look for a branch, use the arrows and Enter to switch to it, or select it and use its activation button. Favorites and recent branches are prioritized and retained per project. « Gérer les branches et les stash » opens the full manager. The Git page retains links to the manager.

<a id="branches-et-fusion"></a>

## Branches and merging

- The list separates the branches into local and remote groups. Use the filter to find a branch by name.
- **`Activer`** changes the branch currently checked out. For a branch on a remote, Galeata reuses its local tracking branch or creates one. A branch checked out in another worktree cannot be activated here.
- **`Créer et activer`** creates a branch from the current position and switches to it.
- **`Fusionner`** opens a comparison with a local or remote source and your chosen local destination. The preview lists the commits to integrate (first 100 shown), the files and a diff of the source changes since the common ancestor. It does not predict conflicts. Merging switches to the selected destination and stays there. It requires a clean working tree and saved tabs. A branch checked out in another worktree cannot be used as the destination. If a reference changes after the preview, refresh the comparison before confirming.

Git retains its protections against overwriting local changes. Galeata asks you to save or close modified tabs before operations that change files. Open files are reread afterward. Edits entered during the operation are preserved and reported as external changes.

<a id="résoudre-les-conflits"></a>

## Resolving conflicts

The **`Conflits`** tab lists files with conflicts to resolve and remains accessible from « Suivre la résolution ». A merge with conflicts opens this tab automatically.

Click on a file to open three panels: destination, editable result, source. The names of branches are shown when available. The common ancestor can be viewed separately. In a narrow window, a selector chooses which version is displayed beside the result.

Use « Conflit précédent » and « Conflit suivant », then choose the destination block, the source block or both. You can also edit the result freely. « Enregistrer et marquer résolu » writes and stages the file. It remains disabled while conflict markers are present. External changes to the file or conflict prevent writes. Close and reopen the editor to use the current state.

The full-version buttons replace the entire file after confirmation; they also allow accepting a deletion. Binary and non-UTF-8 files only offer these full-version choices, preserving their bytes. Symbolic links, submodules and files exceeding read limits require an appropriate tool and manual staging. Rename conflicts are handled according to the unmerged paths reported by Git.

« Terminer la fusion » is available after conflicts have been staged. « Annuler la fusion » returns to the previous state. A confirmation warns that merge resolutions will be discarded. Conflicts from a stash are not presented as an abortable merge. Unsaved changes to the result require confirmation before closing the editor.

<a id="mettre-des-modifications-de-côté"></a>

## Stashing changes

The **`Stash`** offers an optional message. « Créer le stash » sets aside the tracked changes and untracked files, without including files ignored by Git.

After having activated the branch you want, choose:

- **`Appliquer et conserver`** : restores the files and keeps the stash.
- **`Restaurer et retirer (pop)`** : restores files and removes the stash if the operation succeeds. Git keeps the stash in case of conflict.

Restoring also recovers staged changes. The content identifier is checked again when performing the action to avoid restoring a different stash if the list has changed in a terminal.

<a id="synchroniser"></a>

## Synchronize

- **`Récupérer (fetch)`** updates the references of all repositories configured as remotes, without modifying working files.
- **`Mettre à jour (pull)`** advances the branch from its remote-tracking branch, only if a fast-forward is possible. Divergence must be handled explicitly.
- **`Publier (push)`** sends the commits. For the first push, choose the repository to use as the remote in « Branches et stash » : the remote-tracking branch is then configured.

The manager displays remote tracking and the number of commits to push and retrieve. These counts reflect locally known references; fetch refreshes them.

The browser preview simulates these actions using in-memory examples. It never accesses the repository on your computer. Real commands require the desktop application.
