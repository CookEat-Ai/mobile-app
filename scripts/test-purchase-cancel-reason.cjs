const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const i18next = require('i18next');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const compile = file => ts.transpileModule(read(file), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true },
}).outputText;

// Une question et une offre de sortie par session, sans dépendance entre elles.
const flags = {};
vm.runInNewContext(compile('services/sessionFlags.ts'), { exports: flags });
assert.equal(flags.hasAskedPurchaseCancelReasonInSession(), false);
flags.markPurchaseCancelReasonAskedInSession();
assert.equal(flags.hasAskedPurchaseCancelReasonInSession(), true);
assert.equal(flags.hasShownExitOfferInSession(), false, 'asking must not consume the exit offer');

const refs = [];
let cursor = 0;
let effects = [];
const react = { __esModule: true,
  createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
  useRef: initial => { const i = cursor++; refs[i] ??= { current: initial }; return refs[i]; },
  useEffect: fn => effects.push(fn),
};
react.default = react;
const deps = { react,
  'react-native': { Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', StyleSheet: { create: s => s } },
  'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
  'react-i18next': { useTranslation: () => ({ t: key => key }) },
  './ui/AppModal': { AppModal: 'AppModal' },
  '../constants/AppTheme': { AppControl: {}, AppTheme: {}, appStyles: {} },
  '../constants/Layout': { FORM_CONTENT_MAX_WIDTH: 480 },
  '../hooks/useResponsive': { contentColumn: () => ({}) },
  '../services/haptics': { feedback: { selection: () => {} } },
};
const sheet = {};
vm.runInNewContext(compile('components/PurchaseCancelReasonSheet.tsx'), { exports: sheet, require: name => deps[name] });
const answers = [];
const flat = node => !node || typeof node !== 'object' ? [] : Array.isArray(node) ? node.flatMap(flat) : [node, ...flat(node.props?.children)];
const open = () => {
  cursor = 0; effects = [];
  const tree = flat(sheet.PurchaseCancelReasonSheet({ visible: true, onAnswer: r => answers.push(r), onDismiss: () => {} }));
  effects.forEach(fn => fn());
  return tree;
};
const reasons = [...sheet.PURCHASE_CANCEL_REASONS];
assert.deepEqual(reasons, ['price', 'forget_to_cancel', 'not_convinced', 'other']);
for (const reason of reasons) {
  const row = open().find(node => node.props.key === reason);
  row.props.onPress(); row.props.onPress();
  assert.deepEqual(answers.splice(0), [reason], 'a double tap counts once');
}
const tree = open();
tree.find(node => node.type === 'AppModal').props.onRequestClose();
tree.find(node => node.props.key === 'price').props.onPress();
assert.deepEqual(answers.splice(0), [null], 'back skips, and a late tap is ignored');

(async () => {
  for (const locale of ['fr', 'en', 'de', 'es-ES', 'es-MX', 'pt-BR']) {
    const i18n = i18next.createInstance();
    await i18n.init({ lng: locale, fallbackLng: false, interpolation: { escapeValue: false },
      resources: { [locale]: { translation: JSON.parse(read(`locales/${locale}.json`)) } } });
    for (const key of ['cancelAnytime', 'cancelReason.title', 'cancelReason.subtitle', 'cancelReason.skip',
      ...reasons.map(reason => `cancelReason.options.${reason}`)]) assert(i18n.exists(`paywall.${key}`), `${locale} ${key}`);
    for (const count of [1, 7]) {
      const line = i18n.t('paywall.trialPriceLine', { count, price: '49,99 €', period: i18n.t('paywall.periodLabel.annual') });
      assert(line.includes(String(count)) && line.includes('49,99 €') && !line.includes('{{'), `${locale}: ${line}`);
    }
  }
  console.log('Purchase cancel reason: session limits, single answer, skip, and 6 locales passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
