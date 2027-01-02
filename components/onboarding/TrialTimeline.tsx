import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppRadii, AppTheme as theme } from '../../constants/AppTheme';
import { zeroPriceLike } from '../../services/zeroPrice';

type Props = {
  trialDays: number;
  reminderDay: number;
  /** Produit annuel du store. `null` = prix inconnu ou remisé : ne rien annoncer. */
  product: { priceString: string } | null;
};

/** Ce qui se passe pendant l'essai : accès, rappel, puis prix réellement débité. */
export function TrialTimeline({ trialDays, reminderDay, product }: Props) {
  const { t } = useTranslation();
  const steps = [
    {
      icon: 'lock-open',
      label: t('onboarding.reminder.todayLabel'),
      price: product ? zeroPriceLike(product.priceString) : null,
      text: t('onboarding.reminder.timeline.today'),
    },
    {
      icon: 'notifications',
      label: t('onboarding.reminder.midpointLabel', { day: reminderDay }),
      price: null,
      text: t('onboarding.reminder.timeline.midpoint'),
    },
    {
      icon: 'card',
      label: t('onboarding.reminder.renewalLabel', { count: trialDays }),
      price: product ? t('onboarding.reminder.timeline.annualPrice', { price: product.priceString }) : null,
      text: t('onboarding.reminder.timeline.renewal'),
    },
  ] as const;

  return (
    <View style={styles.card}>
      {steps.map((step, index) => (
        <View key={step.icon} style={styles.step} accessible>
          <View style={styles.rail}>
            <View style={styles.icon}>
              <Ionicons name={step.icon} size={20} color={theme.onPrimary} />
            </View>
            {index < steps.length - 1 ? <View style={styles.line} /> : null}
          </View>
          <View style={[styles.copy, index < steps.length - 1 && styles.copySpaced]}>
            <View style={styles.heading}>
              <Text style={styles.label}>{step.label}</Text>
              {step.price ? <Text style={styles.label}>{step.price}</Text> : null}
            </View>
            <Text style={styles.text}>{step.text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    marginTop: 24,
    padding: 18,
    borderRadius: AppRadii.card,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.surface,
  },
  step: { flexDirection: 'row', gap: 14 },
  rail: { alignItems: 'center' },
  icon: {
    width: 40,
    height: 40,
    borderRadius: AppRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.yellow,
  },
  line: { flex: 1, width: 3, backgroundColor: theme.yellowSoft },
  copy: { flex: 1, paddingTop: 7 },
  copySpaced: { paddingBottom: 22 },
  // Un prix long passe sous le libellé au lieu d'être coupé.
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  label: { fontFamily: 'Degular', fontSize: 20, lineHeight: 26, color: theme.ink },
  text: { marginTop: 3, fontFamily: 'CronosPro', fontSize: 16, lineHeight: 21, color: theme.muted },
});
