[English](../en/installation.md) · [Français](../fr/installation.md) · [Español](../es/installation.md) · [Português (Brasil)](installation.md) · [Deutsch](../de/installation.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="installer-galeata"></a>

# Instalar Galeata

Apenas um comando, sem sudo ou dependência para instalar (Linux x86_64) :

```sh
curl -fsSL https://raw.githubusercontent.com/OlivierLB/Galeata/main/install.sh | sh
```

Galeata aparece no menu e comando da aplicação `galeata` é adicionado à `~/.local/bin`. Relacionar os mesmos conjuntos de comandos Galeata actualizados; `sh install.sh --uninstall` remove-o enquanto preserva seus projetos, planos e preferências.

Você precisa **Claude Code ou Codex** Só um deles é suficiente. Galeata detecta-os e guia-o para o primeiro lançamento se não encontrar nenhum.

<details>
<summary>O que o instalador faz</summary>

- Ele baixa o AppImage do último [Lançar](https://github.com/OlivierLB/Galeata/releases) (todas as bibliotecas estão incluídas) SHA-256 checksum.
- Ele extrai em `~/.local/share/galeata`, sem FUSE, que também dá um início mais rápido do que um AppImage montado. Mantém a versão anterior para que possa voltar atrás.
- Ele também mantém as versões usadas por uma janela ou processo auxiliar ainda aberto, a fim de preservar suas bibliotecas. Eles serão limpos em uma instalação posterior, após o fechamento. Relaunch Galeata para usar a nova versão.
- Ele nunca substitui um arquivo que ele não criou, e não toca nos dados da aplicação (`~/.local/share/dev.olivierlb.galeata`).
- Variáveis: `GALEATA_VERSION=v0.2.0` para instalar uma versão precisa, `GALEATA_BIN_DIR` para outra pasta de comandos.

Construído em Ubuntu 22.04: funciona em Pop!_OS 22.04 e distribuições mais recentes. Cada versão também contém um pacote `.deb` (`sudo apt install ./galeata-linux-amd64.deb`).
</details>

Para os desenvolvedores, `python3 scripts/install-linux.py` instalar a última compilação do CI (necessidades GitHub CLI ligado).
