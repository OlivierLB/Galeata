[English](../en/git.md) · [Français](../fr/git.md) · [Español](../es/git.md) · [Português (Brasil)](git.md) · [Deutsch](../de/git.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="gérer-git-dans-galeata"></a>

# Gerenciar o Git Galeata

Clique no nome da branch **no canto inferior esquerdo** para abrir o seletor rápido. Procurar um branch, use as setas e Enter para alternar para ela, ou selecione-a e use seu botão de ativação. Favoritos e branches recentes são priorizados e mantidos por projeto. « Gérer les branches et les stash » abre o gerenciador completo. A página Git mantém os links para o gerenciador.

<a id="branches-et-fusion"></a>

## Ramificações e fusão

- A lista separa o branches em grupos locais e remotos. Use o filtro para encontrar uma branch pelo nome.
- **`Activer`** altera a branch atualmente selecionada. Para uma branch em um remoto, Galeata reutiliza sua branch local de rastreamento ou cria uma. Uma branch em uso em outra worktree não pode ser ativada aqui.
- **`Créer et activer`** cria uma branch a partir da posição atual e alterna para ela.
- **`Fusionner`** abre uma comparação entre uma origem local ou remota e o destino local escolhido. A prévia lista os commits a integrar (os 100 primeiros são exibidos), os arquivos e um diff das alterações da origem desde o ancestral comum. Ela não prevê conflitos. A mesclagem alterna para o destino selecionado e permanece nele. Exige uma árvore de trabalho limpa e abas salvas. Uma branch em uso em outra worktree não pode ser usada como destino. Se uma referência mudar após a prévia, atualize a comparação antes de confirmar.

O Git mantém suas proteções contra a sobrescrita de alterações locais. Galeata pede para salvar ou fechar abas modificadas antes das operações que alteram arquivos. Os arquivos abertos são relidos em seguida. Edições feitas durante a operação são preservadas e reportadas como alterações externas.

<a id="résoudre-les-conflits"></a>

## Resolução de conflitos

A **`Conflits`** lista os arquivos com conflitos a resolver e permanece acessível por « Suivre la résolution ». Uma mesclagem com conflitos abre automaticamente essa aba.

Clique em um arquivo para abrir três painéis: destino, resultado editável, fonte. Os nomes de branches são exibidos quando disponíveis. O ancestral comum pode ser consultado separadamente. Em uma janela estreita, um seletor escolhe a versão exibida ao lado do resultado.

Utilização « Conflit précédent » e « Conflit suivant », depois escolha o bloco do destino, o bloco da origem ou ambos. Também é possível editar livremente o resultado. « Enregistrer et marquer résolu » grava o arquivo e o adiciona ao stage. Permanece desativado enquanto existirem marcadores de conflito. Alterações externas ao arquivo ou ao conflito impedem gravações. Feche e reabra o editor para usar o estado atual.

Os botões de versão completa substituem todo o arquivo após confirmação; também permitem aceitar uma exclusão. Arquivos binários e não UTF-8 oferecem apenas essas opções de versão completa, preservando seus bytes. Links simbólicos, submódulos e arquivos que excedem os limites de leitura exigem uma ferramenta apropriada e intervenção manual staging. Conflitos de renomeação são tratados de acordo com os caminhos não mesclados informados pelo Git.

« Terminer la fusion » fica disponível após adicionar os conflitos resolvidos ao stage. « Annuler la fusion » retorna ao estado anterior. Uma confirmação alerta que as resoluções da mesclagem serão descartadas. Conflitos de um stash não são apresentados como uma mesclagem que pode ser abortada. Alterações não salvas no resultado exigem confirmação antes de fechar o editor.

<a id="mettre-des-modifications-de-côté"></a>

## Salvar alterações em stash

A **`Stash`** oferece uma mensagem opcional. « Créer le stash » coloca de lado as alterações rastreadas e arquivos não rastreados, sem incluir arquivos ignorados pelo Git.

Após ter activado a branch que desejar, escolha:

- **`Appliquer et conserver`** : restaura os arquivos e mantém o stash.
- **`Restaurer et retirer (pop)`** : restaura arquivos e remove o stash Se a operação tiver êxito. Git mantém o stash em caso de conflito.

Restaurar também recupera as alterações adicionadas ao stage. O identificador do conteúdo é verificado novamente ao executar a ação para evitar restaurar um stash se a lista tiver sido alterada num terminal.

<a id="synchroniser"></a>

## Sincronizar

- **`Récupérer (fetch)`** atualiza as referências de todos repositórios configurados como remotos, sem modificar os arquivos de trabalho.
- **`Mettre à jour (pull)`** avança a branch a partir de sua branch de rastreamento remoto, somente se um fast-forward for possível. Divergências devem ser tratadas explicitamente.
- **`Publier (push)`** envia a commits. Para o primeiro push, escolher o repositório para usar como remoto em « Branches et stash » : a branch de rastreamento remoto é então configurada.

O gerenciador exibe o rastreamento remoto e o número de commits para push a enviar e receber. Esses números refletem referências conhecidas localmente; fetch as atualiza.

A prévia do navegador simula essas ações com exemplos em memória. Nunca acessa o repositório em seu computador. Comandos reais exigem o aplicativo de desktop.
