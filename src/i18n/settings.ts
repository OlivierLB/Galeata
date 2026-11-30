import { locales, type Locale } from './locales.ts';
export { locales, localeNames, type Locale } from './locales.ts';
export const domains = ['general', 'preferences', 'files', 'editor', 'git', 'agents', 'plans', 'checks', 'pages', 'integrations'] as const;
export type Domain = typeof domains[number];
export interface LanguageSettings {
  version: 1;
  global: Locale;
  overrides: Partial<Record<Domain, Locale>>;
}
export const languageStorageKey = 'galeata:i18n';
export const defaultLanguageSettings: LanguageSettings = { version: 1, global: 'en', overrides: {} };
const isLocale = (value: unknown): value is Locale => locales.includes(value as Locale);

export function parseLanguageSettings(text: string | null): LanguageSettings {
  try {
    const value = JSON.parse(text ?? 'null');
    if (!value || value.version !== 1) return { ...defaultLanguageSettings, overrides: {} };
    return { version: 1, global: isLocale(value.global) ? value.global : 'en',
      overrides: Object.fromEntries(domains.flatMap(domain => isLocale(value.overrides?.[domain])
        ? [[domain, value.overrides[domain]]] : [])) };
  } catch { return { ...defaultLanguageSettings, overrides: {} }; }
}

function readSettings() {
  try { return parseLanguageSettings(globalThis.localStorage?.getItem(languageStorageKey) ?? null); }
  catch { return parseLanguageSettings(null); }
}
let settings = readSettings();
let storageFailed = false;
const listeners = new Set<() => void>();
export const getLanguageSettings = () => settings;
export const hasLanguageStorageError = () => storageFailed;
export function localeFor(domain: Domain, value = settings): Locale { return value.overrides[domain] ?? value.global; }
export function subscribeLanguage(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function notify() {
  if (typeof document !== 'undefined') document.documentElement.lang = settings.global;
  listeners.forEach(listener => listener());
}
export function saveLanguageSettings(value: LanguageSettings): boolean {
  settings = parseLanguageSettings(JSON.stringify(value));
  try {
    if (!globalThis.localStorage) throw new Error('Storage unavailable');
    globalThis.localStorage.setItem(languageStorageKey, JSON.stringify(settings));
    storageFailed = false;
  } catch { storageFailed = true; }
  notify();
  return !storageFailed;
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('storage', event => {
  if (event.key !== languageStorageKey && event.key !== null) return;
  settings = parseLanguageSettings(event.newValue);
  storageFailed = false;
  notify();
});
notify();
