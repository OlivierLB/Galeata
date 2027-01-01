[English](../en/mascot.md) · [Français](../fr/mascot.md) · [Español](../es/mascot.md) · [Português (Brasil)](mascot.md) · [Deutsch](../de/mascot.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="mascotte-tortue"></a>

# Mascote de tartaruga

A tartaruga parece pequena no fundo da barra de navegação, em vez do antigo espaço pessoal. Permanece visível em cada página e segue as ações reais da aplicação. A autorização, a pergunta ou o plano a ser validado permanecem uma prioridade, mesmo em outra conversa. Sua condição está disponível no viaduto e para os leitores de tela, sem redação sob o personagem. Os acontecimentos de Claude Code e Codex permanecer em consideração quando os comandos estão ocultos no modo « Texte uniquement ».

| Evento | Animação |
| --- | --- |
| Repouso | Olhos à volta dela |
| Refletir ou iniciar o agente | Reflexão |
| Resposta ou alteração de texto | Gravando |
| Escrever um arquivo pelo AI | Gravando |
| Reproduzir arquivos ou pesquisa por lAI | Reflexão |
| Execução de uma ferramenta | Breakdance |
| Comando Git em progresso (fetch, pull, push, commit, branch, fusão, stash, índice...) | Breakdance até ao fim do pedido |
| Commit, push fusão bem sucedida | Grande celebração |
| Outra ação Git bem sucedida | Saltar |
| Criar, renomear, apagar ou salvar um arquivo | A escrever e a saltar |
| Abrir um arquivo ou fim de uma pesquisa | Olhos à volta dela |
| Procurar no projeto ou abrir um comparador | Reflexão |
| A verificação começou desde Galeata | Breakdance e, em seguida, celebração ou má conduta dependendo do resultado |
| Abrir o terminal | Breakdance, em seguida, celebração |
| Autorização, pergunta ou plano a validar | Expectativa |
| Fim da resposta | Celebração |
| Arquivo salvo ou passo concluído | Saltar |
| Fase final do plano concluído | Grande celebração |
| Erro | Maladresa |

Uma celebração reflete um evento recebido; não certifica a qualidade do trabalho ou o sucesso dos testes.

Clicar na tartaruga faz ela dançar. O pequeno botão de pausa memoriza a escolha de animação no navegador. Definir sistema de redução de animação é uma prioridade. As animações param quando a página ou mascote está escondida.

<a id="déclencher-une-réaction-depuis-le-code"></a>

## Activar uma reacção do código

```ts
import { mascot } from './mascot/store.ts';

mascot.react('file-saved'); // Réaction globale temporaire.
mascot.react('text-edit', conversationId); // Une conversation seulement.
```

As ações disponíveis são: `text-edit`, `file-opened`, `file-changed`, `file-saved`, `step-completed`, `plan-completed`, `play` e `error`. Eventos padronizados de agentes automaticamente alimentar `onAgentEvents`Uma nova resposta cancela a reação anterior desta conversa.

Os pedidos passam `src/mascot/requests.ts` A animação de atividade permanece exibida até a resolução ou rejeição da verdadeira promessa. As transações competitivas têm identificadores independentes. Leituras de fundo (`git.status`, `git.overview`, arquivos revisados periodicamente, preferências ... permanecer em silêncio.

Para ligar outra operação assíncrona:

```ts
const finish = mascot.begin(
  { animation: 'working', label: 'Traitement en cours…' },
  { animation: 'success', label: 'Traitement terminé' },
);
try {
  await operation();
  finish('success');
} catch (error) {
  finish('error');
  throw error;
}
```

`getOverview(conversationId)` selecciona o estado da mascote global: AI, erro, operação em curso, reação temporária e atividade AI. A mudança de projeto cancela as reações e ignora as respostas tardias do antigo projeto. Comandos digitados livremente em um terminal não são adivinhados a partir de seu texto; comandos conhecidos vêm de ações do Git e ferramentas de agente.

O registo `src/mascot/animations.ts` define o tabuleiro, poses, taxa e duração das reações. O componente `TurtleMascot` aceitar uma `agentId` e uma alternativa `compact` para a barra de navegação.

<a id="missions-et-mcp"></a>

## Missões e MCP

Chamadas MCP As reacções existentes: `mission.ensure` e `mission.status` desencadear a reflexão, `mission.send` e `mission.results` escrita, `mission.interrupt` espera e `mission.propose_integration` A grande celebração. Erros, autorizações, preferências e redução de animações permanecem em consideração. Uma resposta a uma chamada não prova integração bem sucedida; ver [guia de missão](missions.md).

<a id="images"></a>

## Imagens

Os 33 PNGs fornecidos no arquivo `turtle` conter oito tábuas distintas. Eles são copiados sem modificação em `public/mascot/turtle`em nomes explícitos. `manifest.json` combina cada original com a sua placa e mantém a sua própria SHA-256 checksum ; cópias idênticas compartilham o mesmo arquivo.

O fundo ciano é feito transparente na memória. As poses são separadas e preparadas uma vez por tabuleiro, depois partilhadas entre conversas. A renderização usa uma tela e não faz com que o React seja devolvido a cada imagem ou fragmento de resposta. A animação segue o relógio da tela, com uma renderização limitada de 30 imagens por segundo e um curto derretimento entre as poses para suavizar os movimentos.
