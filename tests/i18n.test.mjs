import test from 'node:test';
import assert from 'node:assert/strict';
import { en, fr, catalogues } from '../src/i18n/catalogues.ts';
import { domains, locales, languageStorageKey, parseLanguageSettings, defaultLanguageSettings } from '../src/i18n/settings.ts';
import { saveLanguageSettings, getLanguageSettings, localeFor, translate, renderMessage, messageReference, plural, formatNumber, hasLanguageStorageError } from '../src/i18n/index.ts';
import { errorMessage, LocalizedError } from '../src/i18n/errors.ts';

const choose = (global = 'en', overrides = {}) => saveLanguageSettings({ version: 1, global, overrides });
test('every locale and domain has complete keys and identical interpolation parameters', () => {
  const params = text => [...new Set([...text.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map(m=>m[1]))].sort();
  for (const locale of locales) for (const domain of domains) {
    const translated = catalogues[locale][domain];
    assert.deepEqual(Object.keys(en[domain]).sort(), Object.keys(translated).sort(), `${locale}.${domain}`);
    for (const [key, value] of Object.entries(en[domain])) {
      assert.ok(value.trim(), `${domain}.${key}`);
      assert.ok(translated[key].trim(), `${locale}.${domain}.${key}`);
      assert.deepEqual(params(value), params(translated[key]), `${locale}.${domain}.${key}`);
    }
  }
});
test('default is English, with validated versioned preferences independent of browser language', () => {
  for (const value of [null, '', '{', 'null', '[]', '{"version":2,"global":"fr"}']) assert.deepEqual(parseLanguageSettings(value), defaultLanguageSettings);
  assert.deepEqual(parseLanguageSettings('{"version":1,"global":"xx","overrides":{"git":"fr","files":"xx","unknown":"en"}}'), { version:1, global:'en', overrides:{git:'fr'} });
  for (const locale of locales) assert.deepEqual(parseLanguageSettings(JSON.stringify({version:1,global:locale,overrides:{git:locale}})), {version:1,global:locale,overrides:{git:locale}});
});
test('domain exceptions win, global changes preserve them, references translate at display time', () => {
  choose('en');
  const label=messageReference('git', 'localBranches');
  assert.equal(renderMessage(label), 'Local branches');
  choose('fr', {git:'en'});
  assert.equal(localeFor('files'),'fr'); assert.equal(localeFor('git'),'en');
  assert.equal(renderMessage(label),'Local branches');
  choose('fr'); assert.equal(renderMessage(label),'Branches locales');
  choose('en', {git:'fr'}); assert.equal(renderMessage(label),'Branches locales');
  const french = fr.git.localBranches;
  try {
    delete fr.git.localBranches;
    assert.equal(renderMessage(label), 'Local branches');
  } finally { fr.git.localBranches = french; }
  assert.equal(translate('git','missing',{},'fr'),'missing');
  assert.equal(renderMessage({domain:'git',key:'futureKey',fallback:'English fallback'}),'English fallback');
  assert.equal(renderMessage('Historical user content'),'Historical user content');
  choose();
});
test('storage failures keep the current choice without claiming successful persistence', () => {
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('Denied');}});
  assert.equal(choose('fr'),false);assert.equal(hasLanguageStorageError(),true);assert.equal(getLanguageSettings().global,'fr');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem(key,value){assert.equal(key,languageStorageKey);JSON.parse(value);}}});
  assert.equal(choose(),true);assert.equal(hasLanguageStorageError(),false);
  if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;
});
test('application errors retain stable codes, parameters and external detail without translating user data', () => {
  const reference=errorMessage({code:'INVALID_BRANCH_NAME',domain:'git',key:'errorInvalidBranchName',params:{},message:'Invalid branch name'},'git');
  const error=new LocalizedError(reference);
  choose('fr');assert.equal(error.message,'Nom de branche invalide');assert.match(String(error),/^INVALID_BRANCH_NAME:/);
  choose('fr',{git:'en'});assert.equal(error.message,'Invalid branch name');
  const raw=errorMessage(new Error('raw OS output'),'git');assert.match(renderMessage(raw),/raw OS output/);
  choose();
});
test('plural and number formatting follow the domain locale', () => {
  choose('fr',{git:'en'});
  assert.equal(plural('files',0,{one:'one',other:'other'}),'one');
  assert.equal(plural('git',0,{one:'one',other:'other'}),'other');
  assert.equal(formatNumber('git',1234.5),'1,234.5');
  choose();
});

test('Spanish, Brazilian Portuguese and German preserve references and English fallback', () => {
  const expected = {es:'Preferencias','pt-BR':'Preferências',de:'Einstellungen'};
  for (const [locale, label] of Object.entries(expected)) {
    choose(locale, {git:'en'});
    assert.equal(translate('preferences','preferences'), label);
    assert.equal(renderMessage(messageReference('git','localBranches')), 'Local branches');
    const catalogue = catalogues[locale].preferences;
    const original = catalogue.preferences;
    try { delete catalogue.preferences; assert.equal(translate('preferences','preferences'),'Preferences'); }
    finally { catalogue.preferences = original; }
  }
  choose('de');assert.equal(formatNumber('git',1234.5),'1.234,5');
  choose('pt-BR');assert.equal(formatNumber('git',1234.5),'1.234,5');
  choose();
});
