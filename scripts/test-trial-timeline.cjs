const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const i18next = require('i18next');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const mod = {};
vm.runInNewContext(ts.transpileModule(read('services/zeroPrice.ts'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: mod });

(async () => {
  for (const locale of ['fr', 'en', 'de', 'es-ES', 'es-MX', 'pt-BR']) {
    const i18n = i18next.createInstance();
    await i18n.init({ lng: locale, fallbackLng: false, interpolation: { escapeValue: false }, resources: { [locale]: { translation: JSON.parse(read(`locales/${locale}.json`)) } } });
    const key = 'onboarding.reminder.timeline';
    for (const name of ['today', 'midpoint', 'renewal']) assert(i18n.exists(`${key}.${name}`), `${locale} ${name}`);
    assert(i18n.t(`${key}.title`, { count: 7 }).includes('7'), locale);
    assert(!i18n.t(`${key}.title`, { count: 1 }).includes('{{'), locale);
    assert(i18n.t(`${key}.annualPrice`, { price: '49,99 €' }).includes('49,99 €'), locale);
    const startTrial = i18n.t('paywall.startTrial', { count: 7 });
    assert(startTrial.includes('7'), locale);
    assert.doesNotMatch(startTrial, /gratui|free|kostenlos|gratis|grátis/i);
    // Le prix doit être connu avant le paywall : plus de « gratuit » sur ces boutons.
    assert.doesNotMatch(i18n.t('onboarding.offerTrial.seeTrial'), /gratui|free|kostenlos|gratis|grátis/i);
  }
  for (const [price, zero] of [['49,99 €', '0 €'], ['$49.99', '$0'], ['₺1.299,00', '₺0'], ['R$ 249,90', 'R$ 0'], ['1\u202f299,00\u00a0€', '0\u00a0€'], ['CHF 1’299.00', 'CHF 0'], ['¥8000', '¥0'], ['indisponible', null]]) {
    assert.equal(mod.zeroPriceLike(price), zero);
  }
  // Une remise par code promo ne doit jamais afficher le prix standard.
  assert.match(read('app/onboarding/reminder.tsx'), /product=\{hasPromoPrice \? null : /);
  assert.match(read('components/ExitOfferPaywallView.tsx'), /styles\.trialPriceLine/);
  // La pastille suit le prix barré, pas l'écart au tarif mensuel.
  assert.match(read('components/ExitOfferPaywallView.tsx'), /shownDiscountPercent = vsAnnualPercent \?\? vsMonthlyPercent/);
  // Le raccourci de l'icône mène à cette offre : il n'annonce aucun pourcentage.
  for (const locale of ['fr', 'en', 'de', 'es-ES', 'es-MX', 'pt-BR']) {
    const { quickActions } = JSON.parse(read(`locales/${locale}.json`));
    assert.doesNotMatch(JSON.stringify(quickActions), /%/, `${locale}: pourcentage figé dans le raccourci`);
  }
  // Degular + ajustement automatique rendait le prix illisible sur iPhone.
  assert.doesNotMatch(read('components/ExitOfferPaywallView.tsx'), /styles\.planPrice\}[^>]*adjustsFontSizeToFit/);
  console.log('Trial timeline: 6 locales, zero price, promo and exit offer passed.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
