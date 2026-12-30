const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
/** The real currency service, with an in-memory storage and a chosen phone currency. */
module.exports = function loadCurrency({ device = 'EUR', storage = new Map(), fail = () => false } = {}) {
  const exports = {};
  const asyncStorage = {
    getItem: async key => { if (fail()) throw Error('storage unavailable'); return storage.get(key) ?? null; },
    setItem: async (key, value) => { if (fail()) throw Error('storage full'); storage.set(key, value); },
    removeItem: async key => { storage.delete(key); },
  };
  const dependencies = {
    '@react-native-async-storage/async-storage': { __esModule: true, default: asyncStorage },
    'expo-localization': { getLocales: () => device ? [{ currencyCode: device }] : [{}] },
    react: { useEffect: effect => { effect(); }, useSyncExternalStore: (_subscribe, read) => read() },
    '../constants/ExchangeRates.json': { __esModule: true, default: require('../../constants/ExchangeRates.json') },
  };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../services/currency.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, { exports, require: name => dependencies[name] });
  return exports;
};
