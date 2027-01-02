[English](../en/installation.md) · [Français](../fr/installation.md) · [Español](../es/installation.md) · [Português (Brasil)](installation.md) · [Deutsch](../de/installation.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="installer-galeata"></a>

# Instalar Galeata

Um comando, sem sudo ou dependências a instalar (Linux x86_64) :

```sh
curl -fsSL https://raw.githubusercontent.com/OlivierLB/Galeata/main/install.sh | sh
```

Galeata aparece no menu de aplicativos, e o comando `galeata` é adicionado a `~/.local/bin`. Executar novamente o mesmo comando atualiza Galeata ; `sh install.sh --uninstall` remove-o enquanto preserva seus projetos, planos e preferências.

Você precisa **Claude Code ou Codex** : basta um dos dois. Galeata detecta os dois e orienta você na primeira inicialização se nenhum for encontrado.

<details>
<summary>O que o instalador faz</summary>

- Baixa a AppImage da versão mais recente [Lançar](https://github.com/OlivierLB/Galeata/releases) (todas as bibliotecas estão incluídas) e verifica sua soma de verificação SHA-256.
- Extrai em `~/.local/share/galeata`, sem FUSE, o que também acelera a inicialização em relação à montagem da AppImage. A versão anterior é preservada para permitir retornar a ela.
- Também mantém as versões utilizadas por uma janela ou processo auxiliar aberto para preservar suas bibliotecas. Elas são limpas em uma instalação posterior, após o encerramento desses processos. Reinicie Galeata para usar a nova versão.
- Ele nunca substitui um arquivo que ele não criou, e não toca nos dados da aplicação (`~/.local/share/dev.olivierlb.galeata`).
- Variáveis: `GALEATA_VERSION=v0.2.0` para instalar uma versão específica, `GALEATA_BIN_DIR` para escolher outro diretório de comandos.

Compilado no Ubuntu 22.04: funciona no Pop!_OS 22.04 e distribuições mais recentes. Cada versão também inclui um pacote `.deb` (`sudo apt install ./galeata-linux-amd64.deb`).
</details>

Para os desenvolvedores, `python3 scripts/install-linux.py` instala a compilação mais recente da CI (requer autenticação no GitHub CLI ).
