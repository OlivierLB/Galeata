[English](../en/git.md) · [Français](../fr/git.md) · [Español](../es/git.md) · [Português (Brasil)](git.md) · [Deutsch](../de/git.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="gérer-git-dans-galeata"></a>

# Gerenciar o Git Galeata

Clique no nome branch **inferior esquerdo** para abrir o seletor rápido. Procurar um branch, use as setas em seguida, digite para ativá-la, ou selecione-a e use seu botão de ativação. Favoritos e branches recentes são prioridades e mantidas por projeto. « Gérer les branches et les stash » Abra o gerente completo. A página Git mantém o acesso ao gestor.

<a id="branches-et-fusion"></a>

## Ramificações e fusão

- A lista separa o branches local e remoto. O filtro permite encontrar uma branch Pelo nome dele.
- **`Activer`** altera a branch comum. Para uma branch distante, Galeata reutilizar a sua branch Monitorização ou criação local. Uma branch utilizado em outra worktree Não pode ser activado aqui.
- **`Créer et activer`** cria uma branch a partir da posição atual e alternar.
- **`Fusionner`** abre uma comparação com uma fonte local ou remota e um destino local de escolha. A visão geral lista o commits integrar (primeiros 100 exibidos), arquivos e diferenças de alterações de código do ancestral comum; Ele não prevê conflitos. A fusão gira para o destino escolhido e fica lá. Requer uma árvore de trabalho limpa e abas salvas. Uma branch ocupado por outro worktree não pode servir como destino. Se uma referência tiver mudado desde a pré-visualização, atualize a comparação antes de confirmar.

Git mantém sua proteção contra esmagamento de modificações locais. Galeata pede para salvar ou fechar as abas modificadas antes de uma operação que altera os arquivos. Os arquivos abertos são lidos após a operação; uma alteração introduzida durante a operação é mantida e reportada como externa.

<a id="résoudre-les-conflits"></a>

## Resolvendo conflitos

Página **`Conflits`** listar os arquivos a serem resolvidos e permanecer acessíveis de « Suivre la résolution ». Uma mesclagem de conflitos abre esta página automaticamente.

Clique em um arquivo para abrir três painéis: destino, resultado editável, fonte. Os nomes de branches são exibidos quando disponíveis. O ancestral comum é consultado separadamente. Em uma janela estreita, um seletor seleciona a versão exibida ao lado do resultado.

Utilização « Conflit précédent » e « Conflit suivant », então escolha um bloco de destino, fonte ou ambos os blocos. Você também pode editar livremente o resultado. « Enregistrer et marquer résolu » escreve e, em seguida, indexa o arquivo; ele permanece desativado enquanto os marcadores de conflito permanecerem. Uma modificação externa do arquivo ou seu conflito bloqueia a escrita: feche e reabra o editor para voltar do estado atual.

Os botões de versão completa substituem todo o arquivo após a confirmação; eles também permitem aceitar uma exclusão. Os arquivos binários e não UTF-8 só oferecem essas escolhas completas, preservando seus bytes. Links simbólicos, submódulos e arquivos que excedem os limites de leitura requerem uma ferramenta adequada e, em seguida, indexação manual. Os conflitos de renome são tratados de acordo com os caminhos não fundidos levantados por Git.

« Terminer la fusion » está disponível uma vez que os conflitos são indexados. « Annuler la fusion » Regressa ao estado anterior; a confirmação impede o encerramento das correcções a esta fusão. Conflitos decorrentes de stash não são apresentados como uma fusão cancelável. Alterações não gravadas no resultado requerem confirmação antes de fechar o editor.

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
