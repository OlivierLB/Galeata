[English](../en/checks.md) · [Français](../fr/checks.md) · [Español](../es/checks.md) · [Português (Brasil)](checks.md) · [Deutsch](../de/checks.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="tests-et-contrôles"></a>

# Ensaios e verificações

O botão **`Tests et contrôles`** abre uma janela usando o componente Preferências e estilo. Selecione uma ou mais verificações e execute a seleção. Comandos usam arquivos salvos no disco. Fechar a janela não os impede; o botão do rodapé indica uma execução activa.

<a id="catalogue-et-configuration"></a>

## Catálogo e configuração

A descoberta é passiva: ela lê os arquivos do projeto sem iniciar um comando. Ele reconhece scripts npm/pnpm/yarn/bun para testar, construir, fiar e digitar, Carga, Go, certas configurações Python, Composer, Maven e scripts .NET. Os scripts de monitoramento ou correção automáticos estão excluídos. A presença do executável é verificada; as dependências do projeto serão realmente verificadas no lançamento.

A busca é limitada a três níveis e mil entradas, excluindo dependências e pastas de compilação. Um controle pode ser adicionado ou modificado na interface: programa, argumentos separados linha por linha, pasta relativa e atraso máximo. Seleções e perfis são registrados por projeto. Uma seleção não contém mais de 32 controles, com 64 comandos personalizados e 20 perfis máximos.

Um projeto pode também fornecer `.galeata/checks.json` :

```json
{
  "custom": [{
    "id": "unit-tests",
    "name": "Tests unitaires",
    "program": "npm",
    "args": ["run", "test:unit"],
    "cwd": "",
    "timeout": 600,
    "origin": "Projet",
    "category": "test"
  }]
}
```

Os caminhos permanecem confinados ao projeto. Uma alteração local com o mesmo identificador substitui a definição do projeto.

<a id="exécution-et-résultats"></a>

## Execução e resultados

Apenas um comando é executado entre janelas Galeata A mesma instalação. Os argumentos são encaminhados diretamente para o programa. O tempo padrão é de 600 segundos, configurável entre 1 e 3.600 segundos. O cancelamento termina o grupo de processo; deixando a aplicação interrompe seus cheques.

Os resultados indicam o comando, pasta, duração, código de saída e status: sucesso, falha, bloqueio, cancelamento, expiração ou saída excessiva. Os erros executáveis e alguns casos Python sem testes são distintos. Os resultados são apresentados por ordem; Ainda não há um explorador de cada teste ou analisador universal JUnit/JSON.

As saídas estão carregadas sob demanda, limitadas aos últimos 16 Kio. Um comando superior a 8 Mio de saída total é interrompido. Oito execuções recentes são mantidas por projeto. Um resultado de uma sessão anterior ou antes de uma modificação do projeto é relatado. Falhas podem ser reeleitas.

O seguimento é baseado em eventos, sem questionamento periódico em repouso. O bloqueio limita o número de comandos simultâneos; cada ferramenta permanece responsável por seus próprios processos paralelos. O modo de visualização do navegador permite que você descubra a seleção e os perfis, mas não executa nenhum controle.

Métodos `checks.*` são reservados para a interface nativa. A história do antigo mecanismo de verificação permanece separada.
