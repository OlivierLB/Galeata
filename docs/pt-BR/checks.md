[English](../en/checks.md) · [Français](../fr/checks.md) · [Español](../es/checks.md) · [Português (Brasil)](checks.md) · [Deutsch](../de/checks.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="tests-et-contrôles"></a>

# Ensaios e verificações

O botão **`Tests et contrôles`** abre uma janela usando o componente Preferências e estilo. Selecione uma ou mais verificações e execute a seleção. Comandos usam arquivos salvos no disco. Fechar a janela não os impede; o botão do rodapé indica uma execução ativa.

<a id="catalogue-et-configuration"></a>

## Catálogo e configuração

A descoberta é passiva: lê os arquivos do projeto sem executar comandos. Reconhece scripts de teste, build, lint e verificação de tipos do npm/pnpm/yarn/bun, Cargo, Go, determinadas configurações do Python, scripts do Composer, Maven e .NET. Scripts de monitoramento e de correção automática são excluídos. A disponibilidade do executável é verificada; as dependências do projeto só são efetivamente verificadas quando o comando é executado.

A descoberta se limita a três níveis e mil entradas, excluindo dependências e diretórios de build. As verificações podem ser adicionadas ou editadas na interface: executável, um argumento por linha, diretório relativo e tempo limite. Seleções e perfis são salvos por projeto. Cada seleção admite até 32 verificações, com no máximo 64 comandos personalizados e 20 perfis.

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

Apenas um comando é executado por vez entre as Galeata janelas da mesma instalação. Os argumentos são passados diretamente ao executável. O tempo limite padrão é de 600 segundos, configurável de 1 a 3.600 segundos. Cancelar encerra o grupo de processos; sair do aplicativo interrompe suas verificações.

Os resultados mostram o comando, diretório, duração, código de saída e status: sucesso, falha, bloqueado, cancelado, tempo limite atingido ou saída excessiva. Erros de executável e certas execuções Python sem testes são diferenciados. Os resultados são exibidos por comando; ainda não há um explorador por teste ou um analisador universal JUnit/JSON.

A saída é carregada sob demanda, limitada aos últimos 16 KiB. Comandos cuja saída total ultrapassa 8 MiB são interrompidos. As oito execuções mais recentes são mantidas por projeto. Resultados de sessão anterior ou anteriores a uma alteração no projeto são sinalizados. Verificações com falha podem ser selecionadas novamente.

O monitoramento é orientado por eventos, sem consultas periódicas quando ocioso. O bloqueio limita os comandos simultâneos; cada ferramenta continua responsável por seus próprios processos paralelos. A prévia no navegador permite selecionar verificações e perfis, mas não executa verificações.

Métodos `checks.*` são reservados à interface nativa. O histórico do mecanismo de verificação antigo é mantido separadamente.
