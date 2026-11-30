import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import LanguagePreferences from '../../src/components/preferences/LanguagePreferences.tsx';
import { getLanguageSettings, saveLanguageSettings, localeFor, languageStorageKey } from '../../src/i18n/index.ts';
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
beforeEach(() => { saveLanguageSettings({ version: 1, global: 'en', overrides: {} }); });

test('global language and overrides update in place and reset independently', () => {
  const { container }=render(<LanguagePreferences />);
  expect(container.querySelector('.domain-language-settings')!.hasAttribute('open')).toBe(false);
  fireEvent.click(container.querySelector('.domain-language-settings > summary')!);
  fireEvent.change(container.querySelector('#application-language')!,{target:{value:'fr'}});
  fireEvent.change(container.querySelector('#language-git')!,{target:{value:'en'}});
  expect(localeFor('files')).toBe('fr');expect(localeFor('git')).toBe('en');
  expect(container.querySelectorAll('select[id^="language-"]')).toHaveLength(10);
  fireEvent.change(container.querySelector('#application-language')!,{target:{value:'en'}});
  expect(getLanguageSettings().overrides.git).toBe('en');
  fireEvent.click(screen.getByRole('button',{name:'Use the application language everywhere'}));
  expect(getLanguageSettings().overrides).toEqual({});
  fireEvent.change(container.querySelector('#application-language')!,{target:{value:'fr'}});
  fireEvent.click(screen.getByRole('button',{name:'Rétablir toutes les langues en anglais'}));
  expect(getLanguageSettings()).toEqual({version:1,global:'en',overrides:{}});
});
test('storage failure is visible while the in-memory choice remains usable', () => {
  const { container }=render(<LanguagePreferences />);
  vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('Quota');});
  fireEvent.change(container.querySelector('#application-language')!,{target:{value:'fr'}});
  expect(screen.getByRole('alert').textContent).toContain('n’a pas pu être enregistré');
  expect(localeFor('general')).toBe('fr');
});
test('another window updates the settings without remounting the form', () => {
  const { container }=render(<LanguagePreferences />);
  const field=container.querySelector('#application-language');
  fireEvent(window,new StorageEvent('storage',{key:languageStorageKey,newValue:JSON.stringify({version:1,global:'fr',overrides:{git:'en'}})}));
  expect(container.querySelector('#application-language')).toBe(field);
  expect((field as HTMLSelectElement).value).toBe('fr');
  expect((container.querySelector('#language-git') as HTMLSelectElement).value).toBe('en');
});
