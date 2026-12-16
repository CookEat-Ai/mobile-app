const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: false } }).outputText, { exports, __DEV__: false, require: name => dependencies[name] || require(name) });
  return exports;
}
const { createShakeDetector } = load('services/shakeGesture.ts');
const detect = createShakeDetector();
const still = { x: 0, y: 0, z: 1 }, peak = { x: 3, y: 0, z: 1 };
assert.equal(detect(still, 0), false);
assert.equal(detect(peak, 100), false);
assert.equal(detect(peak, 200), false); // a sustained acceleration isn't a second shake
assert.equal(detect(still, 250), false);
assert.equal(detect(peak, 400), true);
assert.equal(detect(still, 500), false);
assert.equal(detect(peak, 700), false); // cooldown
const pantry = load('services/planningPantry.ts');
const { createPantryScanHandoff, readPantryScanHandoff } = load('services/pantryScanHandoff.ts', { './planningPantry': pantry });
assert.equal(readPantryScanHandoff(createPantryScanHandoff(['Tomate', 'Tomates'], 'strict')).ingredients.length, 1);
assert.equal(readPantryScanHandoff(createPantryScanHandoff(['Tomate'], 'strict')).pantryMode, 'strict');
assert.equal(readPantryScanHandoff(createPantryScanHandoff(['Tomate'], 'strict')).generate, false);
assert.equal(readPantryScanHandoff(createPantryScanHandoff(['Tomate'], 'strict')).replace, true);
assert.equal(readPantryScanHandoff(createPantryScanHandoff(['Tomate'], 'strict', true)).pantryMode, 'strict');
assert.equal(readPantryScanHandoff(createPantryScanHandoff(['Tomate'], 'priority', true)).generate, false);
assert.equal(readPantryScanHandoff('[{"name":"Tomate"}]').generate, false);
const LEGACY = '6c55589fb804a57bfee80a765b5334852c9395d54fd73d59f0b6607ed37a6a3d';
// One server, one code field: the code's kind decides whether presentation mode comes with it.
function device({ preference = null, failStorage = false, legacyApi = false } = {}) {
  let bound = null, failure = null;
  const codes = { CREATOR: true, USER: false };
  const body = () => ({ data: bound === null ? { active: false, presentationMode: false }
    : legacyApi ? { active: true } : { active: true, presentationMode: codes[bound] } });
  const presentation = load('services/presentationMode.ts', {
    react: { useEffect: fn => fn(), useSyncExternalStore: (_, snapshot) => snapshot() },
    'expo-secure-store': {
      getItemAsync: async () => { if (failStorage) throw Error('storage unavailable'); return preference; },
      setItemAsync: async (_, value) => { preference = value; },
      deleteItemAsync: async () => { preference = null; },
    },
  });
  const access = load('services/reviewerAccess.ts', {
    './presentationMode': presentation,
    './api': { default: {
      activateAdminAccess: async submitted => {
        if (failure) return failure;
        if (!(submitted in codes)) return { error: 'Code invalide.', status: 403 };
        bound = submitted; return body();
      },
      getAdminAccess: async () => failure || body(),
    } },
  });
  return { presentation, access, preference: () => preference, on: () => presentation.usePresentationMode(),
    grant: code => { bound = code; }, fail: value => { failure = value; } };
}
(async () => {
  const creator = device();
  assert.equal(await creator.access.hasReviewerAccess(), false);
  assert.equal(await creator.access.activateReviewerAccess('WRONG'), false);
  assert.equal(creator.preference(), null, 'a refused code changes nothing');
  let refreshed = 0; const unsubscribe = creator.access.subscribeAccessActivated(() => refreshed++);
  assert.equal(await creator.access.activateReviewerAccess(' CREATOR '), true);
  assert.equal(creator.on(), true, 'a creator code brings presentation mode');
  assert.equal(refreshed, 1, 'open screens refresh their access'); unsubscribe();
  assert.equal(creator.access.consumeRecentActivation(), true);
  assert.equal(creator.access.consumeRecentActivation(), false, 'the paywall steps aside only once');
  await creator.presentation.disablePresentationMode();
  assert.equal(await creator.access.hasReviewerAccess(), true);
  assert.equal(creator.on(), false, 'an access check never overrides a manual opt-out');
  assert.equal(await creator.access.activateReviewerAccess('CREATOR'), true);
  assert.equal(creator.on(), true, 'entering the code again turns it back on');

  const user = device();
  assert.equal(await user.access.activateReviewerAccess('USER'), true);
  assert.equal(await user.access.hasReviewerAccess(), true);
  assert.equal(user.on(), false, 'a regular user code never brings presentation mode');
  assert.equal(user.preference(), null);
  assert.equal(await creator.access.activateReviewerAccess('USER'), true);
  assert.equal(creator.on(), false, 'a user code replacing a creator code turns it off');

  const existing = device(); existing.grant('CREATOR');
  assert.equal(await existing.access.hasReviewerAccess(), true);
  assert.equal(existing.on(), true, 'creators already unlocked get it at startup');
  const restarted = device({ preference: 'disabled' }); restarted.grant('CREATOR');
  assert.equal(await restarted.access.hasReviewerAccess(), true);
  assert.equal(restarted.on(), false, 'the opt-out survives a restart');
  const legacy = device({ preference: LEGACY });
  await legacy.presentation.hydratePresentationMode();
  assert.equal(legacy.on(), true, 'mode enabled before the codes were merged stays on');
  const oldApi = device({ legacyApi: true });
  assert.equal(await oldApi.access.activateReviewerAccess('CREATOR'), true);
  assert.equal(oldApi.on(), true, 'an API without the field behaves as before');

  const unavailable = device(); unavailable.grant('CREATOR');
  unavailable.fail({ error: 'Network' });
  assert.equal(await unavailable.access.hasReviewerAccess(), false);
  await assert.rejects(unavailable.access.activateReviewerAccess('CREATOR'), /Network/, 'offline is not a wrong code');
  unavailable.fail({ error: 'Too many', status: 429 });
  await assert.rejects(unavailable.access.activateReviewerAccess('CREATOR'), /Too many/, 'rate limit is not a wrong code');
  const storageFailure = device({ failStorage: true });
  assert.equal(await storageFailure.access.activateReviewerAccess('CREATOR'), true, 'storage failure cannot remove confirmed access');
  assert.equal(await storageFailure.access.hasReviewerAccess(), true);

  const locales = fs.readdirSync('locales').filter(file => file.endsWith('.json')).map(file => JSON.parse(fs.readFileSync('locales/' + file, 'utf8')));
  const used = [...fs.readFileSync('components/AccessCodeModal.tsx', 'utf8').concat(fs.readFileSync('components/AccessCodeControl.tsx', 'utf8')).matchAll(/accessCode\.(\w+)/g)].map(match => match[1]);
  for (const locale of locales) for (const key of used) assert(locale.accessCode[key], 'missing accessCode.' + key);
  console.log('Access code checks passed: shake, creator and user codes, opt-out, legacy mode and API, offline, rate limit, translations and scan modes.');
})().catch(error => { console.error(error); process.exitCode = 1; });
