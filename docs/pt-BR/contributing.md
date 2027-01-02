[English](../en/contributing.md) · [Français](../fr/contributing.md) · [Español](../es/contributing.md) · [Português (Brasil)](contributing.md) · [Deutsch](../de/contributing.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="contribuer-à-galeata"></a>

# Contribuir para Galeata

As correções e melhorias do projeto oficial são bem-vindas. Para uma mudança significativa, primeiro abrir um issue discutir os requisitos.

1. Criar um garfo e um branch dedicado à sua mudança.
2. Siga as instruções de [desenvolvimento](development.md) e as convenções de [CLAUDE.md](../../CLAUDE.md).
3. Verifique as alterações com os comandos apropriados descritos no [guia de desenvolvimento](development.md).
4. Abrir a pull request tendo como destino a próxima branch `release/X.Y.Z` com o modelo adequado descrito abaixo. Antes da primeira tag de versão, use como destino `main`. Apenas o próximo branch para o repositório projeto oficial poderá então abrir uma PR para `main` ; ver [processo de publicação](development.md#cycle-de-publication).

<a id="traductions-obligatoires"></a>

## Traduções obrigatórias

Toda alteração deve ser utilizável em inglês (`en`), Francês (`fr`), Espanhol (`es`), português brasileiro (`pt-BR`) e alemão (`de`). O inglês continua sendo o idioma padrão e de fallback.

Todo texto adicionado ou alterado deve ter cinco traduções no domínio correspondente de `src/i18n/`, com chaves e parâmetros idênticos. Isso inclui erros, mensagens persistidas, validações, dicas de interface e rótulos de acessibilidade. O fallback em inglês oferece robustez, mas não substitui traduções ausentes. Conteúdo do usuário, nomes técnicos e saídas externas permanecem inalterados.

Verifique rótulos longos em alemão e janelas estreitas: botões e campos não devem transbordar, e mudar o idioma deve preservar as entradas. Use as variáveis visuais existentes.

Para documentação, edite os arquivos-fonte em `docs/fr/`, então regenerar as quatro traduções com `npm run docs:translate`. Inclua os guias gerados e seus caches na mesma contribuição. As instruções de [guia de tradução](translation.md).

Antes de ti commit, correr `npm run i18n:check`, `npm test` e `npm run docs:check-translations`, bem como controles específicos de mudança. A CI verifica os catálogos e as traduções da documentação sem baixar um modelo. Preencha a checklist multilíngue do modelo MR/PR.

<a id="format-des-mrpr"></a>

## Formato de MR/PR

Cada MR (GitLab) ou PR (GitHub) usa um destes três modelos. O título segue a convenção Conventional Commits, por exemplo `feat: add session search` ou `fix: preserve terminal selection` ; escreva a descrição em inglês ou francês.

| Tipo | Quando usá-lo | GitHub | GitLab |
| --- | --- | --- | --- |
| Padrão | Funcionalidade, melhoria ou alteração mista | [Modelo padrão](../../.github/pull_request_template.md) | [Default](../../.gitlab/merge_request_templates/Default.md) |
| Correção | Bug cujo comportamento esperado precisa ser restaurado | [Correção](../../.github/PULL_REQUEST_TEMPLATE/correction.md) | [Correção](../../.gitlab/merge_request_templates/Correction.md) |
| Manutenção | Documentação, dependências, CI, testes isolados ou refatoração sem mudança funcional | [Manutenção](../../.github/PULL_REQUEST_TEMPLATE/maintenance.md) | [Manutenção](../../.gitlab/merge_request_templates/Maintenance.md) |

No GitHub, o modelo padrão é a descrição inicial. Para outro tipo, copie o arquivo correspondente. No GitLab, selecione o modelo na lista de modelos de descrição. As plataformas disponibilizarão esses modelos após sua integração na branch padrão.

Os três modelos mantêm os mesmos títulos na mesma ordem: `Context`, `Changes`, `Verification`, `Risks and deployment`, `References`. Mantenha esses títulos, substitua as instruções por fatos e remova comentários de ajuda. Uma frase por seção basta para uma MR pequena. Marque uma seção não aplicável como « N/A » ou « Sans objet » com uma pequena razão.

Nas verificações, liste os comandos realmente executados e seus resultados, depois as verificações não executadas e o motivo. Inclua observações manuais úteis, especialmente em mudanças visuais. Nas correções, descreva a reprodução e o comportamento antes e depois. Mencione migrações, compatibilidade ou ações de implantação apenas quando aplicáveis.

Os agentes devem ler e preencher o modelo mesmo quando criam uma PR por CLI ou MCP e atualizar a descrição se o escopo mudar. As regras permanentes estão em [CLAUDE.md](../../CLAUDE.md#merge-requests-et-pull-requests) e [AGENTS.md](../../AGENTS.md).

<a id="licence-des-contributions"></a>

## Licenciamento das contribuições

Ao enviar uma contribuição para integração no Galeata, você concorda em submetê-la sob a [PolyForm Shield 1.0.0](../../LICENSE)Você deve ter os direitos necessários para apresentá-lo. Você mantém seus direitos autorais; nenhuma transferência de propriedade é solicitada.

Identifique materiais de terceiros e suas licenças. Não envie código confidencial, segredos ou conteúdo com licença incompatível.

<a id="utilisation-et-forks"></a>

## Utilização e garfos

O uso pessoal e profissional e a modificação são permitidos conforme a licença. Forks para preparar contribuições são bem-vindos. A licença não exige contribuições. Restringe a oferta de produtos concorrentes, inclusive gratuitos, conforme o texto oficial e suas exceções. Não bloqueia cópias tecnicamente nem proíbe forks em geral no GitHub.
