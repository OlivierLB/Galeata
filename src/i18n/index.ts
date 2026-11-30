import { en, catalogues } from './catalogues.ts';
import { domains, localeFor, subscribeLanguage, type Domain, type Locale } from './settings.ts';
export { domains, locales, localeNames, localeFor, getLanguageSettings, saveLanguageSettings, subscribeLanguage, hasLanguageStorageError, languageStorageKey } from './settings.ts';
export type { Domain, Locale, LanguageSettings } from './settings.ts';

export type MessageKey<D extends Domain> = keyof typeof en[D] & string;
type Params<S extends string> = S extends `${string}{${infer P}}${infer Rest}` ? P | Params<Rest> : never;
type Arguments<S extends string> = [Params<S>] extends [never] ? [params?: Record<string, string | number>]
  : [params: Record<Params<S>, string | number>];
export function t<D extends Domain, K extends MessageKey<D>>(domain: D, key: K, ...args: Arguments<(typeof en)[D][K] & string>): string {
  return translate(domain, key, args[0]);
}
export function translate(domain: Domain, key: string, params: Record<string, string | number> = {}, locale = localeFor(domain)): string {
  const english = en[domain] as Record<string, string>;
  const translated = catalogues[locale]?.[domain] as Record<string, string> | undefined;
  const message = translated?.[key] ?? english[key] ?? key;
  return message.replace(/\{([A-Za-z0-9_]+)\}/g, (match, name: string) => String(params[name] ?? match));
}
export function formatNumber(domain: Domain, value: number) { return new Intl.NumberFormat(localeFor(domain)).format(value); }
export function sharedText(domain: Domain, key: MessageKey<'general'>) { return translate('general', key, {}, localeFor(domain)); }
export function formatDate(domain: Domain, value: number | string | Date, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(localeFor(domain), options).format(new Date(value));
}
export function plural<const T extends string>(domain: Domain, count: number, forms: { one: T; other: T }): T {
  return new Intl.PluralRules(localeFor(domain)).select(count) === 'one' ? forms.one : forms.other;
}
export function formatRelativeTime(domain: Domain, timestamp: number) {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  const value = minutes < 1 ? 0 : minutes < 60 ? minutes : minutes < 1440 ? Math.floor(minutes / 60) : Math.floor(minutes / 1440);
  const unit = minutes < 1 ? 'second' : minutes < 60 ? 'minute' : minutes < 1440 ? 'hour' : 'day';
  return new Intl.RelativeTimeFormat(localeFor(domain), { numeric: 'auto' }).format(-value, unit);
}
export interface MessageReference { domain: Domain; key: string; params?: Record<string, string | number>; fallback: string; localeDomain?: Domain; details?: string; code?: string }
export type DisplayMessage = string | MessageReference;
export function messageReference<D extends Domain, K extends MessageKey<D>>(domain: D, key: K, ...args: Arguments<(typeof en)[D][K] & string>): MessageReference {
  return { domain, key, params: args[0], fallback: translate(domain, key, args[0], 'en') };
}
export function renderMessage(value: DisplayMessage): string {
  if (typeof value === 'string') return value;
  const known = Object.hasOwn(en[value.domain], value.key);
  const message = known ? translate(value.domain, value.key, value.params, localeFor(value.localeDomain ?? value.domain)) : value.fallback;
  return message + (value.details ? ` ${value.details}` : '');
}
/** Old persisted records and user content stay plain; only explicit references are localized. */
export function storedMessage(fallback: string, reference: unknown): string {
  if (!reference || typeof reference !== 'object') return fallback;
  const value = reference as Partial<MessageReference>;
  if (!domains.includes(value.domain as Domain) || typeof value.key !== 'string' || typeof value.fallback !== 'string') return fallback;
  return renderMessage(value as MessageReference);
}
export function englishMessage(domain: Domain, key: string, params?: Record<string, string | number>) { return translate(domain, key, params, 'en'); }
export function localeTag(locale: Locale) { return ({ en: 'en-US', fr: 'fr-FR', es: 'es', 'pt-BR': 'pt-BR', de: 'de-DE' } as const)[locale]; }
function updateTitle() {
  if (typeof document !== 'undefined') document.title = t('general', 'appTitle');
}
subscribeLanguage(updateTitle);
updateTitle();
