import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { messages, locales, createFormatters } from '../src/i18n.js';
import { DEFAULTS, calculateFunnel } from '../src/calculator.js';

function leafEntries(object, prefix = '') {
  return Object.entries(object).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'object' ? leafEntries(value, path) : [[path, value]];
  });
}

test('Spanish is selectable alongside the existing English and Bulgarian languages', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const selector = html.match(/<select id="language">([\s\S]*?)<\/select>/)[1];
  const options = [...selector.matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)]
    .map(([, value, label]) => [value, label]);
  assert.deepEqual(options, [['en', 'English'], ['bg', 'Български'], ['es', 'Español']]);
  assert.deepEqual(locales, { en: 'en-US', bg: 'bg-BG', es: 'es-ES' });
  // Every selectable language needs a bundled flag, independent of emoji fonts.
  for (const [language] of options) {
    const svg = await readFile(new URL(`../src/flags/${language}.svg`, import.meta.url), 'utf8');
    assert.match(svg, /<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, language);
    assert.match(svg, /viewBox="0 0 20 13"/, language);
    assert.match(svg, /<path\b/, language);
  }
});

test('all languages cover the same labels, accessibility text, currencies and errors', async () => {
  const expected = leafEntries(messages.en).map(([key]) => key).sort();
  for (const language of Object.keys(locales)) {
    const entries = leafEntries(messages[language]);
    assert.deepEqual(entries.map(([key]) => key).sort(), expected, language);
    for (const [key, value] of entries) assert.ok(typeof value === 'string' && value.trim(), `${language}.${key}`);
  }
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const [, key] of html.matchAll(/data-i18n="([^"]+)"/g)) assert.ok(messages.es[key], key);
  assert.equal(messages.es.prospects, 'Contactos');
  assert.equal(messages.es.leads, 'Interesados');
  assert.equal(messages.es.customers, 'Clientes');
  assert.equal(messages.es.monthsAxis, 'Meses');
  assert.equal(messages.es.month, 'Mes');
  assert.equal(messages.es.people, 'personas');
});

test('Spanish formats result counts, chart numbers and percentages with es-ES conventions', () => {
  const format = createFormatters('es');
  assert.equal(format.number(25000), '25.000');
  assert.equal(format.rate(0.4), '40,00\u00a0%');
  assert.equal(format.percent(0.0001), '0,01\u00a0%');
  assert.equal(format.compact(12500), '12,5\u00a0mil');
});

test('Spanish tooltip dates use Spanish month names and stable UTC dates', () => {
  const format = createFormatters('es');
  assert.equal(format.date(new Date('2026-01-08T00:00:00Z')), '8 ene');
  assert.equal(format.date(new Date('2026-05-08T00:00:00Z'), { year: 'numeric' }), '8 may 2026');
});

test('only USD, EUR and GBP are selectable and translated in every language', async () => {
  const supported = ['USD', 'EUR', 'GBP'];
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const selector = html.match(/<select id="currency"[^>]*>([\s\S]*?)<\/select>/)[1];
  const options = [...selector.matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)]
    .map(([, value, label]) => [value, label]);
  assert.deepEqual(options.map(([value]) => value), supported);
  assert.deepEqual(options.map(([, label]) => label), supported.map(code => messages.en.currencies[code]));
  for (const language of Object.keys(locales)) {
    assert.deepEqual(Object.keys(messages[language].currencies), supported, language);
    const localized = createFormatters(language);
    for (const code of supported) assert.ok(localized.currencySymbol(code), `${language}.${code}`);
    assert.equal(localized.currencySymbol('EUR'), '€', language);
  }
  const format = createFormatters('es');
  assert.equal(format.currencySymbol('EUR'), '€');
  assert.equal(format.currencySymbol('USD'), 'US$');
  assert.equal(format.currencySymbol('GBP'), 'GBP');
});

test('every calculator validation reason has its own Spanish message', () => {
  const cases = [
    [{ revenue: 0 }, 'revenue', 'moneyError'],
    [{ start: '' }, 'dates', 'dateError'],
    [{ end: '2026-05-01' }, 'dates', 'dateOrderError'],
    [{ end: '2028-05-08' }, 'dates', 'dateLengthError'],
    [{ leadRate: 0 }, 'leadRate', 'rateError'],
    [{ revenue: 1e12, orderValue: 0.01, leadRate: 1, prospectRate: 1 }, 'revenue', 'sizeError']
  ];
  for (const [update, field, reason] of cases) {
    const result = calculateFunnel({ ...DEFAULTS, ...update });
    assert.equal(result.valid, false);
    assert.equal(result.errors[field], reason);
    assert.ok(messages.es[reason]);
    assert.notEqual(messages.es[reason], messages.en[reason]);
  }
  assert.match(messages.es.moneyError, /0,01.*1\.000\.000\.000\.000/);
});

test('formatting across languages preserves calculations and existing locale behavior', () => {
  const result = calculateFunnel(DEFAULTS);
  const before = structuredClone(result);
  for (const language of ['en', 'es', 'bg', 'en']) {
    const format = createFormatters(language);
    for (const series of ['prospects', 'leads', 'customers']) format.number(result[series]);
    format.date(result.months[0].start);
    format.percent(result.customers / result.prospects);
  }
  assert.deepEqual(result, before);
  assert.deepEqual([result.prospects, result.leads, result.customers], [125, 25, 10]);
  assert.equal(createFormatters('en').number(25000), '25,000');
  assert.equal(createFormatters('en').rate(0.4), '40.00%');
  assert.equal(createFormatters('bg').number(25000), '25\u00a0000');
  assert.equal(createFormatters('bg').rate(0.4), '40,00%');
  assert.equal(messages.en.language, 'Language');
  assert.equal(messages.bg.language, 'Език');
});
