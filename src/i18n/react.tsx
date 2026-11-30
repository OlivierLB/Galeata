import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';
import { localeFor, subscribeLanguage, type Domain } from './settings.ts';

const DomainContext = createContext<Domain>('general');
/** Subscribe to the effective locale only: unrelated overrides do not rerender this domain. */
export function useLocale(domain: Domain) {
  return useSyncExternalStore(subscribeLanguage, () => localeFor(domain), () => 'en' as const);
}
export function useDomain() { const domain = useContext(DomainContext); useLocale(domain); return domain; }
export function LanguageDomain({ domain, children }: { domain: Domain; children: ReactNode }) {
  useLocale(domain);
  return <DomainContext.Provider value={domain}>{children}</DomainContext.Provider>;
}
