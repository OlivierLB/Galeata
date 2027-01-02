[English](../en/mascot.md) · [Français](../fr/mascot.md) · [Español](../es/mascot.md) · [Português (Brasil)](mascot.md) · [Deutsch](../de/mascot.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="mascotte-tortue"></a>

# Mascote de tartaruga

A tartaruga aparece na parte inferior da barra de navegação, no lugar da antiga área pessoal. Permanece visível em todas as páginas e reage à atividade real do aplicativo. Uma solicitação de permissão, pergunta ou plano aguardando aprovação tem prioridade, mesmo em outra conversa. Seu status está disponível ao passar o mouse e para leitores de tela, sem um rótulo abaixo do personagem. Eventos de Claude Code e Codex ainda são refletidos quando os comandos estão ocultos em « Texte uniquement ».

| Evento | Animação |
| --- | --- |
| Repouso | Olha ao redor |
| Agente pensando ou iniciando | Pensando |
| Resposta ou edição de texto | Gravando |
| Arquivo gravado pelo AI | Gravando |
| Arquivo lido ou pesquisa realizada pelo AI | Pensando |
| Execução de ferramenta | Breakdance |
| Comando Git em progresso (fetch, pull, push, commit, branch, mesclagem, stash, índice...) | Breakdance até a conclusão da solicitação |
| Commit, push ou mesclagem bem-sucedida | Grande comemoração |
| Outra ação Git bem sucedida | Saltar |
| Criar, renomear, apagar ou salvar um arquivo | Escreve e depois pula |
| Arquivo aberto ou pesquisa concluída | Olha ao redor |
| Pesquisa do projeto ou visualizador de diff aberto | Pensando |
| Verificação iniciada por Galeata | Breakdance, seguido de comemoração ou movimento desajeitado conforme o resultado |
| Abrir o terminal | Breakdance, em seguida, celebração |
| Solicitação de permissão, pergunta ou plano aguardando aprovação | Aguardando |
| Fim da resposta | Celebração |
| Arquivo salvo ou passo concluído | Saltar |
| Etapa final do plano concluída | Grande comemoração |
| Erro | Movimento desajeitado |

Uma comemoração reflete um evento recebido; não certifica a qualidade do trabalho nem a aprovação dos testes.

Clique na tartaruga para fazê-la dançar. O pequeno botão de pausa salva sua configuração de animação no navegador. A preferência de movimento reduzido do sistema tem prioridade. As animações param quando a página ou o mascote fica oculto.

<a id="déclencher-une-réaction-depuis-le-code"></a>

## Activar uma reacção do código

```ts
import { mascot } from './mascot/store.ts';

mascot.react('file-saved'); // Réaction globale temporaire.
mascot.react('text-edit', conversationId); // Une conversation seulement.
```

As ações disponíveis são: `text-edit`, `file-opened`, `file-changed`, `file-saved`, `step-completed`, `plan-completed`, `play` e `error`. Eventos normalizados de agentes alimentam automaticamente `onAgentEvents`. Uma nova resposta cancela a reação anterior nessa conversa.

Os pedidos passam `src/mascot/requests.ts` : a animação de atividade permanece visível até que a promise seja resolvida ou rejeitada. Operações simultâneas têm IDs independentes. Leituras em segundo plano (`git.status`, `git.overview`, arquivos relidos periodicamente, preferências…) permanecem silenciosas.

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

`getOverview(conversationId)` seleciona o estado global do mascote: aguardando uma AI, erro, operação em andamento, reação temporária e atividade do AI. Trocar de projeto cancela reações e ignora respostas tardias do projeto anterior. Comandos livres do terminal não são inferidos pelo texto; comandos conhecidos vêm das ações Git e ferramentas dos agentes.

O registro `src/mascot/animations.ts` define a sprite sheet, poses, taxa de quadros e duração da reação. O componente `TurtleMascot` aceita um `agentId` opcionalmente, e a variante `compact` para a barra de navegação.

<a id="missions-et-mcp"></a>

## Missões e MCP

Chamadas MCP chamadas de missão disparam reações existentes: `mission.ensure` e `mission.status` disparam o estado de pensamento, `mission.send` e `mission.results` escrita, `mission.interrupt` espera e `mission.propose_integration` uma grande comemoração. Erros, solicitações de permissão, preferências e configurações de movimento reduzido continuam sendo respeitados. Uma reação a uma chamada não comprova integração bem-sucedida; consulte o [guia de missão](missions.md).

<a id="images"></a>

## Imagens

Os 33 arquivos PNG fornecidos na pasta `turtle` contêm oito sprite sheets distintas. São copiados sem alterações para `public/mascot/turtle`, com nomes descritivos. `manifest.json` associa cada original à sua sprite sheet e retém seu soma de verificação SHA-256 ; cópias idênticas compartilham o mesmo arquivo.

O fundo ciano se torna transparente em memória. As poses são extraídas e preparadas uma vez por sprite sheet e depois compartilhadas entre conversas. A renderização usa um canvas e não dispara uma nova renderização do React a cada quadro ou fragmento de resposta. A animação segue o relógio de exibição, limitada a 30 quadros por segundo, com uma breve transição entre poses.
