[English](../en/dependabot.md) · [Français](../fr/dependabot.md) · [Español](../es/dependabot.md) · [Português (Brasil)](dependabot.md) · [Deutsch](../de/dependabot.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="dependabot--traitement-des-retours"></a>

# Dependabot: retornando o processamento

<a id="mises-à-jour-pr-dependabot"></a>

## Atualizações (PR Dependabot)

`.github/dependabot.yml` Abre RPs semanais para npm, carga e GitHub Ações.
Fluxo de trabalho `.github/workflows/dependabot-auto-merge.yml` ativa a mesclagem automática
da GitHub nestes RP, apenas para:

- actualizações de patch (`semver-patch`) ;
- atualizações menores para uma versão estável (`>= 1.0`).

A fusão só se realiza após a aprovação dos controles obrigatórios. `main`
(`frontend`, `native`). Ainda há necessidade de ler à mão: grandes atualizações e
atualizações menores de uma versão `0.x` (incompatível no sentido de semver).

Lado dos pré-requisitos repository : opção « Allow auto-merge » activada.

Para limitar o número de PRs, as atualizações de patch são agrupadas em um
apenas RP semanal por diretório (npm root, crash-relay, carga). As apostas
dias menores e maiores permanecem RP por vício: um menor `0.x` maio
quebrar a compatibilidade e não deve ser fundido em um lote.

<a id="mises-à-jour-ignorées"></a>

### Actualizações desconhecidas

| Pacote | Actualizações desconhecidas | Justificação | Criado |
| --- | --- | --- | --- |
| `monaco-editor` | menor (`0.x`) | 0.58 movimentosAPI TypeScript (`typescriptDefaults`, `getTypeScriptWorker`...) utilizado por `EditorSurface.tsx` e `languageClient.ts` ; PR #29 quebrou a construção. | Remover regra `ignore` da `.github/dependabot.yml` com migração Mónaco. |

<a id="écarts-de-dépendances-imposés"></a>

### Diferenças de dependência impostas

| Pacote | Versão instalada | Necessidade ignorada | Justificação | Criado |
| --- | --- | --- | --- | --- |
| `stanza` ( ferramenta de tradução doc) | 1.12.2 | `argostranslate` 1.11.0 exige `stanza==1.10.1` | 1.10.1 é vulnerável ao GHSA-v5jw-96jm-7h2c (CVE-2026-54499): carregamento de modelo por picles inseguros. `scripts/requirements-docs.txt` é, portanto, instalado com `pip install --no-deps`. | Voltar à instalação normal quando nova versão do pacote `argostranslate` aceitar `stanza >= 1.12.2`. |

<a id="alertes-de-sécurité-acceptées"></a>

## Alertas de segurança aceites

Cada alerta rejeitado está aqui listado com a sua justificação.

| Anúncios | Pacote | Decisão | Justificação |
| --- | --- | --- | --- |
| GHSA-wrw7-89jp-8q8g (RUSTSEC-2024-0429) | `glib` 0, 18, 5 (Ruste) | Rejeitado: Código vulnerável não utilizado | Dependência Transitiva de Tauri 2 → `gtk` 0.18; nenhuma actualização possível antes da passagem de Tauri para GTK 4. `VariantStrIter` não é chamado por Galeata Ou os seus vícios. |

Uma regra de auto-triagem (Configurações → Código de segurança → Regras de Dependbot) fecha
automaticamente este aviso se reaparecer. Não direcionar o pacote inteiro `glib` :
Uma opinião futura que é verdadeiramente alcançável seria mascarada.
