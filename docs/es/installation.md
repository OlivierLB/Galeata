[English](../en/installation.md) · [Français](../fr/installation.md) · [Español](installation.md) · [Português (Brasil)](../pt-BR/installation.md) · [Deutsch](../de/installation.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="installer-galeata"></a>

# Instala Galeata

Un solo comando, sin sudo ni dependencias que instalar (Linux x86_64) :

```sh
curl -fsSL https://raw.githubusercontent.com/OlivierLB/Galeata/main/install.sh | sh
```

Galeata aparece en el menú de aplicaciones y el comando `galeata` se añade a `~/.local/bin`. Ejecutar de nuevo el mismo comando actualiza Galeata ; `sh install.sh --uninstall` elimina mientras preserva sus proyectos, planes y preferencias.

Necesitas **Claude Code o Codex** : basta uno de los dos. Galeata los detecta y te orienta al iniciar por primera vez si no encuentra ninguno.

<details>
<summary>Lo que hace el instalador</summary>

- Descarga la AppImage de la última [Liberación](https://github.com/OlivierLB/Galeata/releases) (incluye todas las bibliotecas) y comprueba su suma de verificación SHA-256.
- La extrae en `~/.local/share/galeata`, sin FUSE, lo que también permite iniciar más rápido que al montar la AppImage. Conserva la versión anterior para poder volver a ella.
- También conserva las versiones en uso por una ventana abierta o un proceso auxiliar para preservar sus bibliotecas. Se limpian en una instalación posterior cuando se cierren esos procesos. Reinicia Galeata para usar la nueva versión.
- Nunca reemplaza un archivo que no creó, y no toca los datos de la aplicación (`~/.local/share/dev.olivierlb.galeata`).
- Variables: `GALEATA_VERSION=v0.2.0` para instalar una versión concreta, `GALEATA_BIN_DIR` para elegir otro directorio de comandos.

Compilada en Ubuntu 22.04: funciona en Pop!_OS 22.04 y distribuciones más recientes. Cada versión incluye también un paquete `.deb` (`sudo apt install ./galeata-linux-amd64.deb`).
</details>

Para los desarrolladores, `python3 scripts/install-linux.py` instala la compilación más reciente de CI (requiere GitHub CLI con la sesión iniciada).
