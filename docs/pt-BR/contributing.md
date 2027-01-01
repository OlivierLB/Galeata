[English](../en/contributing.md) · [Français](../fr/contributing.md) · [Español](../es/contributing.md) · [Português (Brasil)](contributing.md) · [Deutsch](../de/contributing.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="contribuer-à-galeata"></a>

# Contribuir para Galeata

As correções e melhorias do projeto oficial são bem-vindas. Para uma mudança significativa, primeiro abrir um issue discutir os requisitos.

1. Criar um garfo e um branch dedicado à sua mudança.
2. Siga as instruções [desenvolvimento](development.md) e a [CLAUDE.md](../../CLAUDE.md).
3. Verifique as alterações com os comandos apropriados descritos no [guia de desenvolvimento](development.md).
4. Abrir a pull request Próxima branch `release/X.Y.Z` com o modelo adaptado descrito a seguir. Antes da primeira tag de versão, o alvo é `main`. Apenas o próximo branch preparação da repository oficial pode então abrir um PR para `main` ; ver [processo de publicação](development.md#cycle-de-publication).

<a id="traductions-obligatoires"></a>

## Traduções obrigatórias

Cada evolução deve ser utilizável em inglês (`en`), Francês (`fr`), Espanhol (`es`), Português (`pt-BR`) e alemão (`de`). O inglês continua a ser o idioma padrão e de emergência.

Qualquer texto adicionado ou modificado deve ter as suas cinco traduções no campo correspondente de `src/i18n/`, com as mesmas chaves e parâmetros. Isto inclui erros, mensagens persistentes, validações, boletins e rótulos de acessibilidade. A dobra inglesa serve para robustez e não substitui uma tradução em falta. Conteúdo do usuário, nomes técnicos e saídas externas permanecem inalterados.

Verifique etiquetas alemãs longas e janelas estreitas: nenhum botão ou campo deve transbordar, e uma mudança de idioma deve manter as entradas. Usar variáveis visuais existentes.

Para documentação, modificar as fontes de `docs/fr/`, então regenerar as quatro traduções com `npm run docs:translate`. Inclua os guias gerados e seus caches na mesma contribuição. As instruções de [guia de tradução](translation.md).

Antes de ti commit, correr `npm run i18n:check`, `npm test` e `npm run docs:check-translations`, bem como controles específicos de mudança. A CI Verifica catálogos e traduções de documentos sem descarregar um modelo. Complete o checklist multilingual do modelo RM/RP.

<a id="format-des-mrpr"></a>

## Formato de RM/RP

Cada RM (GitLab) ou PR (GitHub) utiliza um destes três modelos. O título segue os Commits Convencionais, por exemplo `feat: add session search` ou `fix: preserve terminal selection` ; A descrição está em francês.

| Tipo | Quando usá-lo | GitHub | GitLab |
| --- | --- | --- | --- |
| Padrão | Funcionalidade mista, melhoria ou alteração | [Modelo padrão](../../.github/pull_request_template.md) | [Padrão](../../.gitlab/merge_request_templates/Default.md) |
| Correcção | Erro com comportamento esperado para recuperar | [Correcção](../../.github/PULL_REQUEST_TEMPLATE/correction.md) | [Correcção](../../.gitlab/merge_request_templates/Correction.md) |
| Manutenção | Documentação, dependências, CI, testes isolados ou refatoração sem alteração funcional | [Manutenção](../../.github/PULL_REQUEST_TEMPLATE/maintenance.md) | [Manutenção](../../.gitlab/merge_request_templates/Maintenance.md) |

Ligado GitHub, o modelo padrão serve como a descrição padrão ; para outro tipo, copie o conteúdo do arquivo correspondente. Ligado GitLab, selecione o modelo na lista de modelos de descrição. Estes modelos serão propostos pela plataforma uma vez integrada no branch padrão.

Os três modelos mantêm os mesmos títulos na mesma ordem: **Contexto**, **Alterações**, **Verificação**, **Riscos e implantação**, **Referências**. Mantenha esses títulos, substitua as indicações por fatos e remova os comentários de ajuda. Uma frase por entrada é suficiente para um pequeno RM. Uma posição sem aplicação « Sans objet » com uma pequena razão.

Nas verificações, indicar os comandos realmente executados e seus resultados, em seguida, os controles não executados com sua razão. Adicione observações manuais úteis, incluindo modificação visual. Para uma correcção, descrever a reprodução e o comportamento antes/depois. Mencionar ações de migração, compatibilidade ou implantação apenas quando aplicável.

Os agentes devem ler e preencher o modelo mesmo ao criar CLI ou MCP, em seguida, atualizar a descrição se o perímetro muda. Existem regras sustentáveis [CLAUDE.md](../../CLAUDE.md#merge-requests-et-pull-requests) e [AGENTES. md](../../AGENTS.md).

<a id="licence-des-contributions"></a>

## Licenciamento das contribuições

Ao apresentar uma contribuição a integrar Galeata, você concorda em propô-lo sob a licença [PolyForm Shield 1.0.0](../../LICENSE)Você deve ter os direitos necessários para apresentá-lo. Você mantém seus direitos autorais; nenhuma transferência de propriedade é solicitada.

Reporte itens de terceiros e suas licenças. Não envie nenhum código confidencial, segredos ou conteúdo cuja licença seria incompatível.

<a id="utilisation-et-forks"></a>

## Utilização e garfos

O uso pessoal e profissional e as alterações são permitidos nas condições da licença. Garfos para preparar uma contribuição são bem-vindos. A licença não obriga a contribuir; restringe o fornecimento de produtos concorrentes, mesmo gratuitamente, de acordo com seu texto oficial e exceções. Não constitui um bloqueio técnico de cópias nem uma proibição geral de garfos GitHub.
