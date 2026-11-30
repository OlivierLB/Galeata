export const locales = ['en', 'fr', 'es', 'pt-BR', 'de'] as const;
export type Locale = typeof locales[number];
export const localeNames: Record<Locale, string> = { en: 'English', fr: 'Français', es: 'Español', 'pt-BR': 'Português (Brasil)', de: 'Deutsch' };
