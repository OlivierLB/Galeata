import { expect, test } from './fixtures.ts';

test('la branche du pied de page ouvre les branches locales et distantes, puis permet une fusion explicite', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Gérer les branches : main', exact: true }).click();
  await page.getByRole('button', { name: 'Gérer les branches et les stash…', exact: true }).click();
  const manager = page.getByRole('dialog', { name: 'Branches et stash' });
  await expect(manager.getByRole('heading', { name: 'Branches locales' })).toBeVisible();
  await expect(manager.getByRole('heading', { name: 'Branches distantes' })).toBeVisible();
  await manager.getByRole('tab', { name: /Stash/ }).click();
  await manager.getByRole('button', { name: 'Créer le stash', exact: true }).click();
  await manager.getByRole('tab', { name: /Branches/ }).click();
  await manager.getByRole('button', { name: 'Activer feature/interface', exact: true }).click();
  await expect(manager).toContainText('Remplacer la branche active main par feature/interface');
  await manager.getByRole('button', { name: 'Changer de branche', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Gérer les branches : feature/interface', exact: true }),
  ).toBeVisible();
  await manager
    .getByRole('button', { name: 'Fusionner main dans feature/interface', exact: true })
    .click();
  await expect(manager.getByRole('combobox', { name: 'Source', exact: true })).toHaveValue('local:main');
  await expect(manager.getByRole('combobox', { name: 'Destination', exact: true })).toHaveValue('feature/interface');
  await expect(manager).toContainText('1 commits à intégrer');
  await manager
    .getByRole('button', { name: 'Fusionner dans feature/interface', exact: true })
    .click();
  await expect(manager.getByRole('status')).toContainText('Opération terminée');
  await manager
    .getByRole('textbox', { name: 'Nouvelle branche depuis feature/interface' })
    .fill('feature/test-ui');
  await manager.getByRole('button', { name: 'Créer et activer', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Gérer les branches : feature/test-ui', exact: true }),
  ).toBeVisible();
  await manager.getByRole('button', { name: 'Activer origin/feature/plan', exact: true }).click();
  await manager.getByRole('button', { name: 'Changer de branche', exact: true }).click();
  await expect(manager).toContainText('origin/feature/plan');
  await expect(
    page.getByRole('button', { name: 'Gérer les branches : feature/plan', exact: true }),
  ).toBeVisible();
});

test('mettre de côté, changer de branche et restaurer le stash sans terminal', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Git', exact: true }).click();
  const review = page.getByRole('region', { name: 'Relecture du code' });
  await review.getByRole('button', { name: 'Stash', exact: true }).click();
  const manager = page.getByRole('dialog', { name: 'Branches et stash' });
  await manager
    .getByRole('textbox', { name: 'Mettre les modifications de côté' })
    .fill('Travail à reprendre');
  await manager.getByRole('button', { name: 'Créer le stash', exact: true }).click();
  await expect(manager.locator('.git-stash-row')).toContainText('Travail à reprendre');
  await expect(review.getByRole('heading', { name: 'Tout est à jour.' })).toBeVisible();
  await manager.getByRole('tab', { name: /Branches/ }).click();
  await manager.getByRole('button', { name: 'Activer feature/interface', exact: true }).click();
  await manager.getByRole('button', { name: 'Changer de branche', exact: true }).click();
  await manager.getByRole('tab', { name: /Stash/ }).click();
  await manager.getByRole('button', { name: 'Restaurer et retirer (pop)', exact: true }).click();
  await expect(manager).toContainText('Restaurer les fichiers sur feature/interface');
  await manager.getByRole('button', { name: 'Restaurer et retirer', exact: true }).click();
  await expect(manager.getByRole('heading', { name: 'Aucun stash en attente.' })).toBeVisible();
  await manager.getByRole('button', { name: 'Fermer la gestion Git' }).click();
  await expect(review.locator('.git-change-path')).toContainText('README.md');
  await review.getByRole('button', { name: 'Récupérer', exact: true }).click();
  await expect(page.locator('.turtle-mascot')).toHaveAttribute('data-animation', 'step');
  await expect(page.locator('.turtle-mascot canvas')).toHaveAttribute(
    'aria-label',
    'Mascotte : Références Git actualisées',
  );
  await expect(
    page.getByRole('alert').filter({ hasText: 'Références distantes actualisées.' }),
  ).toBeVisible();
});

test('les onglets non enregistrés bloquent les changements de fichiers mais laissent fetch disponible', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Fichiers', exact: true }).click();
  const editor = page.getByRole('region', { name: 'Fichiers du projet' });
  await editor.locator('.view-lines').click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type('Brouillon non enregistré');
  await page.getByRole('button', { name: 'Gérer les branches : main', exact: true }).click();
  await page.getByRole('button', { name: 'Gérer les branches et les stash…', exact: true }).click();
  const manager = page.getByRole('dialog', { name: 'Branches et stash' });
  await expect(manager).toContainText('Des onglets contiennent du texte non enregistré');
  await expect(
    manager.getByRole('button', { name: 'Activer feature/interface', exact: true }),
  ).toBeDisabled();
  await expect(
    manager.getByRole('button', { name: 'Récupérer (fetch)', exact: true }),
  ).toBeEnabled();
  await manager.getByRole('button', { name: 'Fermer la gestion Git' }).click();
  await expect(editor.locator('.view-lines')).toContainText('Brouillon non enregistré');
});


test('le sélecteur rapide filtre au clavier et conserve les favoris', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Gérer les branches : main', exact: true }).click();
  const picker = page.getByRole('dialog', { name: 'Branches', exact: true });
  const search = picker.getByRole('combobox', { name: 'Filtrer les branches', exact: true });
  await search.fill('feature/interface');
  await picker.getByRole('button', { name: 'Ajouter aux favoris', exact: true }).click();
  await expect(picker.getByRole('option')).toContainText('Favori');
  await search.press('Enter');
  await expect(picker).not.toBeVisible();
  await page.getByRole('button', { name: 'Gérer les branches : feature/interface', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Branches', exact: true }).getByRole('option').filter({ hasText: 'feature/interface' })).toContainText('Favori');
});

test('fusion vers une autre destination puis résolution visuelle et finalisation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Gérer les branches : main', exact: true }).click();
  await page.getByRole('button', { name: 'Gérer les branches et les stash…', exact: true }).click();
  const manager = page.getByRole('dialog', { name: 'Branches et stash', exact: true });
  await manager.getByRole('tab', { name: /Stash/ }).click();
  await manager.getByRole('button', { name: 'Créer le stash', exact: true }).click();
  await manager.getByRole('tab', { name: /Branches/ }).click();
  await manager.getByRole('button', { name: 'Fusionner feature/conflicts dans main', exact: true }).click();
  await manager.getByRole('combobox', { name: 'Destination', exact: true }).selectOption('feature/interface');
  await expect(manager).toContainText('Branche active après la fusion : feature/interface.');
  await manager.getByRole('button', { name: 'Fusionner dans feature/interface', exact: true }).click();
  await expect(manager.getByRole('tab', { name: 'Conflits', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(manager.getByRole('button', { name: 'Terminer la fusion', exact: true })).toBeDisabled();
  await manager.getByRole('button', { name: 'src/conflict.ts Résoudre', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Résoudre les conflits : src/conflict.ts', exact: true });
  await expect(editor.getByRole('button', { name: 'Enregistrer et marquer résolu', exact: true })).toBeDisabled();
  await expect(editor.locator('.conflict-result .view-lines')).toContainText('<<<<<<< HEAD');
  await editor.getByRole('button', { name: 'Garder le bloc de feature/conflicts', exact: true }).click();
  await expect(editor.locator('.conflict-result .view-lines')).toContainText('Bonjour');
  await expect(editor.locator('.conflict-result .view-lines')).not.toContainText('<<<<<<<');
  await editor.getByRole('button', { name: 'Enregistrer et marquer résolu', exact: true }).click();
  await expect(editor).not.toBeVisible();
  await expect(manager).toContainText('Tous les fichiers sont résolus.');
  await manager.getByRole('button', { name: 'Terminer la fusion', exact: true }).click();
  await expect(manager).not.toContainText('Fusion en cours');
  await manager.getByRole('button', { name: 'Fermer la gestion Git' }).click();
  await expect(page.getByRole('button', { name: 'Gérer les branches : feature/interface', exact: true })).toBeVisible();
});


test('un brouillon de résolution se conserve à l’annulation et la fusion peut être abandonnée', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Gérer les branches : main', exact: true }).click();
  await page.getByRole('button', { name: 'Gérer les branches et les stash…', exact: true }).click();
  const manager = page.getByRole('dialog', { name: 'Branches et stash', exact: true });
  await manager.getByRole('tab', { name: /Stash/ }).click();
  await manager.getByRole('button', { name: 'Créer le stash', exact: true }).click();
  await manager.getByRole('tab', { name: /Branches/ }).click();
  await manager.getByRole('button', { name: 'Fusionner feature/conflicts dans main', exact: true }).click();
  await manager.getByRole('button', { name: 'Fusionner dans main', exact: true }).click();
  await manager.getByRole('button', { name: 'src/conflict.ts Résoudre', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Résoudre les conflits : src/conflict.ts', exact: true });
  await expect(editor.locator('.conflict-result .view-lines')).toBeVisible();
  await editor.getByRole('button', { name: 'Garder les deux blocs', exact: true }).click();
  await editor.getByRole('button', { name: 'Fermer l’éditeur de conflits', exact: true }).click();
  await expect(editor).toContainText('Abandonner votre résolution non enregistrée et fermer ?');
  await editor.getByRole('button', { name: 'Retour', exact: true }).click();
  await expect(editor.locator('.conflict-result .view-lines')).toContainText('Bonjour');
  await editor.getByRole('button', { name: 'Fermer l’éditeur de conflits', exact: true }).click();
  await editor.getByRole('button', { name: 'Continuer', exact: true }).click();
  await expect(editor).not.toBeVisible();
  await manager.getByRole('button', { name: 'Annuler la fusion', exact: true }).click();
  await manager.locator('.git-operation-confirm').getByRole('button', { name: 'Annuler la fusion', exact: true }).click();
  await expect(manager).not.toContainText('Fusion en cours');
});

test('les longs libellés allemands et les panneaux de conflit tiennent en fenêtre étroite', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('galeata:i18n', JSON.stringify({ version: 1, global: 'de', overrides: {} })));
  await page.goto('/');
  await page.locator('footer').getByRole('button').first().click();
  const picker = page.locator('.branch-picker');
  await picker.getByRole('combobox').fill('feature/conflicts');
  await picker.getByRole('button', { name: 'Mergen / vergleichen…', exact: true }).click();
  const manager = page.locator('.git-manager');
  // The preview starts with a local change, which must be stashed first.
  await manager.getByRole('button', { name: 'Zurück', exact: true }).click();
  await manager.getByRole('tab', { name: /Stash/ }).click();
  await manager.getByRole('button', { name: 'Stash erstellen', exact: true }).click();
  await manager.getByRole('tab', { name: /Branches/ }).click();
  await manager.getByRole('button', { name: 'Zusammenführung von feature/conflicts in main', exact: true }).click();
  await page.setViewportSize({ width: 900, height: 850 });
  expect(await manager.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await manager.getByRole('button', { name: 'Zusammenführung mit main', exact: true }).click();
  await manager.locator('.git-conflict-file').click();
  const editor = page.locator('.merge-conflicts-dialog');
  await expect(editor.locator('.conflict-result .view-lines')).toBeVisible();
  await expect(editor.locator('.conflict-source')).not.toBeVisible();
  await editor.locator('.conflict-side-toggle select').selectOption('source');
  await expect(editor.locator('.conflict-source')).toBeVisible();
  await expect(editor.locator('.conflict-destination')).not.toBeVisible();
  expect(await editor.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await editor.screenshot({ path: '/tmp/galeata-git-conflicts-narrow.png' });
  await page.setViewportSize({ width: 1500, height: 950 });
  await expect(editor.locator('.conflict-destination')).toBeVisible();
  await editor.screenshot({ path: '/tmp/galeata-git-conflicts-wide.png' });
});
