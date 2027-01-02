[English](../en/dependabot.md) · [Français](../fr/dependabot.md) · [Español](../es/dependabot.md) · [Português (Brasil)](dependabot.md) · [Deutsch](../de/dependabot.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="dependabot--traitement-des-retours"></a>

# Dependabot: gestão de atualizações e alertas

<a id="mises-à-jour-pr-dependabot"></a>

## Atualizações (PR Dependabot)

`.github/dependabot.yml` abre PRs semanais para npm, Cargo e GitHub Ações.
O workflow `.github/workflows/dependabot-auto-merge.yml` ativa a mesclagem automática
ligado GitHub nestes RP, apenas para:

- atualizações de patch (`semver-patch`) ;
- atualizações menores para uma versão estável (`>= 1.0`).

As mesclagens só ocorrem depois que as verificações obrigatórias passam no `main`
(`frontend`, `native`). A revisão manual continua obrigatória para atualizações major e
atualizações minor de uma versão `0.x` (incompatíveis segundo SemVer).

Pré-requisito para a repositório : opção « Allow auto-merge » ativado.

Para reduzir o número de PRs, as atualizações patch são agrupadas em uma
PR semanal por diretório (npm raiz, crash-relay, Cargo). Atualizações minor
e major continuam em uma PR por dependência: uma atualização minor `0.x` maio
pode quebrar a compatibilidade e não deve ser mesclada em lote.

<a id="mises-à-jour-ignorées"></a>

### Atualizações ignoradas

| Pacote | Atualizações ignoradas | Justificação | Quando remover |
| --- | --- | --- | --- |
| `monaco-editor` | menor (`0.x`) | 0.58 move o API TypeScript (`typescriptDefaults`, `getTypeScriptWorker`…) usada por `EditorSurface.tsx` e `languageClient.ts` ; PR #29 quebrou a construção. | Remova a regra `ignore` ligado `.github/dependabot.yml` ao migrar o Monaco. |

<a id="écarts-de-dépendances-imposés"></a>

### Substituições obrigatórias de dependências

| Pacote | Versão instalada | Requisito substituído | Justificação | Quando remover |
| --- | --- | --- | --- | --- |
| `stanza` (ferramenta de tradução da documentação) | 1.12.2 | `argostranslate` 1.11.0 exige `stanza==1.10.1` | 1.10.1 está vulnerável a GHSA-v5jw-96jm-7h2c (CVE-2026-54499): carregamento inseguro de modelos pickle. `scripts/requirements-docs.txt` é, portanto, instalado com `pip install --no-deps`. | Volte à instalação normal quando uma nova versão do `argostranslate` aceitar `stanza >= 1.12.2`. |

<a id="alertes-de-sécurité-acceptées"></a>

## Alertas de segurança aceites

Cada alerta rejeitado está aqui listado com a sua justificação.

| Alerta de segurança | Pacote | Decisão | Justificação |
| --- | --- | --- | --- |
| GHSA-wrw7-89jp-8q8g (RUSTSEC-2024-0429) | `glib` 0, 18, 5 (Ruste) | Dispensado: código vulnerável não utilizado | Dependência transitiva do Tauri 2 → `gtk` 0.18; não é possível atualizar antes da migração do Tauri para GTK 4. `VariantStrIter` não é chamado por Galeata nem suas dependências. |

Uma regra de triagem automática (Settings → Code security → Dependabot rules) fecha
automaticamente esse alerta se ele reaparecer. Não aplique a regra ao pacote inteiro `glib` :
um alerta futuro sobre uma vulnerabilidade realmente acessível ficaria oculto.
