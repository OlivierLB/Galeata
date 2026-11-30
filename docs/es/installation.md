[English](../en/installation.md) · [Français](../fr/installation.md) · [Español](installation.md) · [Português (Brasil)](../pt-BR/installation.md) · [Deutsch](../de/installation.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="installer-galeata"></a>

# Instala Galeata

Sólo un comando, sin sudo o dependencia para instalar (Linux x86_64) :

```sh
curl -fsSL https://raw.githubusercontent.com/OlivierLB/Galeata/main/install.sh | sh
```

Galeata aparece en el menú de aplicación y el comando `galeata` se añade en `~/.local/bin`. Relanzar los mismos comandos Galeata hasta la fecha; `sh install.sh --uninstall` elimina mientras preserva sus proyectos, planes y preferencias.

Necesitas **Claude Code o Codex** Sólo uno de ellos es suficiente. Galeata los detecta y los guía al primer lanzamiento si no encuentra ninguno.

<details>
<summary>Lo que hace el instalador</summary>

- Se descarga la AppImage desde el último [Liberación](https://github.com/OlivierLB/Galeata/releases) (todas las bibliotecas están incluidas) SHA-256 checksum.
- Extrae en `~/.local/share/galeata`, sin FUSE, que también da un comienzo más rápido que una AppImage montada. Mantiene la versión anterior para que pueda volver.
- También mantiene abiertas las versiones utilizadas por una ventana o un proceso auxiliar para preservar sus bibliotecas. Serán limpiados en una instalación posterior, después del cierre. Relaunch Galeata para usar la nueva versión.
- Nunca reemplaza un archivo que no creó, y no toca los datos de la aplicación (`~/.local/share/dev.olivierlb.galeata`).
- Variables: `GALEATA_VERSION=v0.2.0` para instalar una versión precisa, `GALEATA_BIN_DIR` para otra carpeta de comandos.

Construido en Ubuntu 22.04: funciona en Pop!_OS 22.04 y distribuciones más recientes. Cada lanzamiento también contiene un paquete `.deb` (`sudo apt install ./galeata-linux-amd64.deb`).
</details>

Para los desarrolladores, `python3 scripts/install-linux.py` instalar la última compilación de la CI (necesidades GitHub CLI conectado).
