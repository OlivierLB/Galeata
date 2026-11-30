import { test as base } from '@playwright/test';
export { expect } from '@playwright/test';
export type { Page, Locator, BrowserContext } from '@playwright/test';

/** Historical UI scenarios explicitly exercise French. language.spec covers English defaults and mixed locales. */
export const test = base.extend({ page: async ({ page, context }, use) => {
  await context.addInitScript(() => {
    if (!localStorage.getItem('galeata:i18n')) localStorage.setItem('galeata:i18n', JSON.stringify({ version: 1, global: 'fr', overrides: {} }));
  });
  await use(page);
} });
