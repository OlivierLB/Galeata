import { beforeEach } from 'vitest';
import { saveLanguageSettings } from '../../src/i18n/index.ts';

// Existing component fixtures exercise the French catalogue explicitly.
// Language-specific tests override this fixture with their own settings.
beforeEach(() => { saveLanguageSettings({ version: 1, global: 'fr', overrides: {} }); });
