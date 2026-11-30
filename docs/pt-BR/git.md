[English](../en/git.md) · [Français](../fr/git.md) · [Español](../es/git.md) · [Português (Brasil)](git.md) · [Deutsch](../de/git.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="gérer-git-dans-galeata"></a>

# Gerenciar o Git Galeata

Clique no nome branch **inferior esquerdo** para abrir « Branches et stash », de qualquer página. A página Git oferece o mesmo acesso acima da visão geral e do comparador.

<a id="branches-et-fusion"></a>

## Ramificações e fusão

- A lista separa o branches local e remoto. O filtro permite encontrar uma branch Pelo nome dele.
- **`Activer`** altera a branch comum. Para uma branch distante, Galeata reutilizar a sua branch Monitorização ou criação local. Uma branch utilizado em outra worktree Não pode ser activado aqui.
- **`Créer et activer`** cria uma branch a partir da posição atual e alternar.
- **`Fusionner`** integra branch seleccionado na branch activo. A confirmação mostra explicitamente a origem e o destino. Para alterar o destino, primeiro ative isto branch.

Git mantém sua proteção contra esmagamento de modificações locais. Galeata pede para salvar ou fechar as abas modificadas antes de uma operação que altera os arquivos. Os arquivos abertos são lidos após a operação; uma alteração introduzida durante a operação é mantida e reportada como externa.

Em caso de conflito, abra os arquivos relevantes, corrija-os e indexe-os. « Terminer la fusion » está disponível uma vez que os conflitos são indexados. « Annuler la fusion » Regressa ao estado anterior; a confirmação impede o encerramento das correcções a esta fusão. Conflitos decorrentes de stash não são apresentados como uma fusão cancelável.

<a id="mettre-des-modifications-de-côté"></a>

## Colocar as alterações de lado

Página **`Stash`** propõe uma mensagem opcional. « Créer le stash » coloca de lado as alterações rastreadas e arquivos não rastreados, sem incluir arquivos ignorados pelo Git.

Após ter activado a branch escolher:

- **`Appliquer et conserver`** : restaura os arquivos e mantém o stash.
- **`Restaurer et retirer (pop)`** : restaura arquivos e, em seguida, remove o stash Se a operação tiver êxito. Git mantém o stash em caso de conflito.

A restauração também restaura as alterações indexadas. Identificador de conteúdo é verificado no momento da ação para evitar restaurar outro stash se a lista tiver sido alterada num terminal.

<a id="synchroniser"></a>

## Sincronizar

- **`Récupérer (fetch)`** atualiza as referências de todos repositories Remoto, sem alterar arquivos de trabalho.
- **`Mettre à jour (pull)`** Encaminhar a branch de seu rastreamento remoto, somente se fast-forward é possível. Resta abordar explicitamente uma divergência.
- **`Publier (push)`** enviar commits. Para o primeiro push, escolher o repository remoto em « Branches et stash » : o rastreamento remoto é configurado.

Gerenciador exibe rastreamento remoto e números de commits publicar e recuperar. Estes números reflectem referências localmente conhecidas; fetch Actualiza-os.

A visualização do navegador simula essas ações em seus exemplos de memória. Ele nunca tem acesso. repository Local. Os comandos reais requerem uma aplicação de tela.
