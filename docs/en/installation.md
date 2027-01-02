[English](installation.md) · [Français](../fr/installation.md) · [Español](../es/installation.md) · [Português (Brasil)](../pt-BR/installation.md) · [Deutsch](../de/installation.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="installer-galeata"></a>

# Install Galeata

One command, with no sudo or dependencies to install (Linux x86_64) :

```sh
curl -fsSL https://raw.githubusercontent.com/OlivierLB/Galeata/main/install.sh | sh
```

Galeata appears in the application menu, and the command `galeata` is added to `~/.local/bin`. Running the same command again updates Galeata ; `sh install.sh --uninstall` removes it while preserving your projects, plans and preferences.

You need **Claude Code or Codex** : either one is sufficient. Galeata detects them and guides you at first launch if neither is found.

<details>
<summary>What the installer does</summary>

- It downloads the AppImage from the latest [Release](https://github.com/OlivierLB/Galeata/releases) (all libraries are included) and verifies its SHA-256 checksum.
- It extracts it into `~/.local/share/galeata`, without FUSE, which also makes startup faster than mounting the AppImage. It keeps the previous version so you can roll back.
- It also retains versions used by an open window or helper process to preserve their libraries. They are cleaned up on a subsequent install once those processes close. Relaunch Galeata to use the new version.
- It never replaces a file it did not create, and does not touch the application data (`~/.local/share/dev.olivierlb.galeata`).
- Variables: `GALEATA_VERSION=v0.2.0` to install a specific version, `GALEATA_BIN_DIR` to select a different command directory.

Built on Ubuntu 22.04: runs on Pop!_OS 22.04 and newer distributions. Each release also includes a package `.deb` (`sudo apt install ./galeata-linux-amd64.deb`).
</details>

For developers, `python3 scripts/install-linux.py` installs the latest build from CI (requires GitHub CLI to be signed in).
