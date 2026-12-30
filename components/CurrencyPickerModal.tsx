import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppRadii, AppTheme as theme, appStyles } from '../constants/AppTheme';
import { CURRENCY_OPTIONS, deviceCurrency, savePreferredCurrency, usePreferredCurrency, type CurrencyOption } from '../services/currency';
import { feedback } from '../services/haptics';
import { AppScreenHeading } from './AppScreenHeading';
import { NavigationIconButton } from './NavigationIconButton';
import { AppModal as Modal } from './ui/AppModal';

const SHEET_WIDTH = 560;

/** Changes the currency of every price and budget, including the plans already created. */
export function CurrencyPickerModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  // The iPhone Duo camera sits in the top right corner, over the sheet header.
  const headerInset = Math.max(0, insets.right - Math.max(0, width - SHEET_WIDTH) / 2);
  const current = usePreferredCurrency();
  const device = deviceCurrency();
  const select = (value: CurrencyOption | null) => {
    if (value !== current) feedback.selection();
    void savePreferredCurrency(value).then(onClose, () => feedback.error());
  };
  const options = [
    { value: null, title: t('currency.automatic'), detail: device },
    ...CURRENCY_OPTIONS.map(value => ({ value, title: t(`currency.names.${value}`), detail: value as string })),
  ];
  return <Modal visible={visible} transparent presentationStyle="overFullScreen" statusBarTranslucent onRequestClose={onClose}>
    <TouchableWithoutFeedback onPress={onClose}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback>
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 16, maxHeight: height - insets.top - 24 }]}>
            <View style={{ paddingRight: headerInset }}>
              <AppScreenHeading title={t('currency.title')} action={<NavigationIconButton kind="close" onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} />} />
              <Text style={styles.help}>{t('currency.help')}</Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {options.map(({ value, title, detail }) => {
                const selected = value === current;
                return <TouchableOpacity key={value || 'automatic'} style={[styles.option, selected && styles.optionSelected]} onPress={() => select(value)}
                  accessibilityRole="radio" accessibilityState={{ checked: selected }}>
                  <Text style={[styles.name, selected && styles.textSelected]}>{title}</Text>
                  {detail ? <Text style={[styles.code, selected && styles.textSelected]}>{detail}</Text> : null}
                </TouchableOpacity>;
              })}
            </ScrollView>
          </View>
        </TouchableWithoutFeedback>
      </View>
    </TouchableWithoutFeedback>
  </Modal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { backgroundColor: theme.background, width: '100%', maxWidth: SHEET_WIDTH, borderTopLeftRadius: AppRadii.sheet, borderTopRightRadius: AppRadii.sheet, padding: 20, overflow: 'hidden' },
  help: { ...appStyles.subtitle, marginBottom: 16 },
  option: { minHeight: 58, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderRadius: AppRadii.control, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface, marginBottom: 10 },
  optionSelected: { backgroundColor: theme.yellow, borderColor: theme.yellow },
  name: { flex: 1, fontFamily: 'Degular', fontSize: 19, color: theme.ink },
  code: { fontFamily: 'CronosProBold', fontSize: 15, color: theme.muted },
  textSelected: { color: appStyles.buttonText.color },
});
