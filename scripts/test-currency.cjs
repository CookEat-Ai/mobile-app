const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const loadCurrency = require('./helpers/currency.cjs');
const app = require('../constants/ExchangeRates.json');
const near = (actual, expected, message) => assert(Math.abs(actual - expected) < 0.01, `${message}: ${actual} / ${expected}`);

(async () => {
  const storage = new Map();
  const currency = loadCurrency({ device: 'ARS', storage });
  assert.equal(await currency.currentCurrency(), 'ARS', 'the phone region decides until a choice is made');
  await currency.savePreferredCurrency('USD');
  assert.equal(await currency.currentCurrency(), 'USD');
  assert.equal(currency.usePreferredCurrency(), 'USD', 'open screens update at once');
  assert.equal(await loadCurrency({ device: 'ARS', storage }).currentCurrency(), 'USD', 'the choice survives a restart');

  // The plan from the creator's video: 7,857.71 ARS spent on a 36,954 ARS budget.
  const cost = { currency: 'ARS', country: 'AR', amount: 7857.71, perServing: 7857.71, low: 5000, high: 10000, knownAmount: 7857.71 };
  const display = currency.useCurrencyConversion('ARS');
  assert.equal(display.currency, 'USD');
  near(36954 * display.rate, 24.46, 'an existing budget is converted');
  const converted = currency.convertCost(cost, 'USD');
  near(converted.amount, 5.20, 'an existing plan is converted'); assert.equal(converted.country, 'AR', 'the price level stays local');
  assert.equal(cost.currency, 'ARS', 'the saved plan is not modified');
  assert.equal(currency.convertCost({ ...cost, amount: null }, 'USD').amount, null);
  assert.equal(currency.convertCost(undefined, 'USD'), undefined);
  const unknown = currency.currencyConversion('ZZZ', 'USD');
  assert.equal(unknown.currency, 'ZZZ', 'an unknown rate never shows a false price'); assert.equal(unknown.rate, 1);

  await currency.savePreferredCurrency(null);
  assert.equal(await currency.currentCurrency(), 'ARS'); assert.equal(storage.size, 0);
  assert.equal(await loadCurrency({ device: 'EUR', storage: new Map([['app_currency', 'broken']]) }).currentCurrency(), 'EUR');
  assert.equal(await loadCurrency({ device: 'EUR', fail: () => true }).currentCurrency(), 'EUR', 'unreadable storage keeps the phone currency');

  for (const code of currency.CURRENCY_OPTIONS) {
    assert(app.perEUR[code] > 0, `rate for ${code}`);
    for (const language of ['fr', 'en', 'de', 'es-ES', 'es-MX', 'pt-BR']) assert(require(`../locales/${language}.json`).currency.names[code], `${code} in ${language}`);
  }
  const api = path.join(__dirname, '../../api/src/data/ingredient-prices.json');
  const prices = JSON.parse(fs.readFileSync(api, 'utf8'));
  assert.deepEqual(app.perEUR, { ...prices.additionalExchangeRatesPerEUR, ...prices.exchangeRatesPerEUR, EUR: 1 }, 'the app and the API share the same rates');
  console.log('Currency passed: phone default, saved choice, existing plans, unknown rates, translations and API rates.');
})().catch(error => { console.error(error); process.exitCode = 1; });
