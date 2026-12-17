import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppRadii, AppTheme as theme, appStyles } from '../constants/AppTheme';
import { FitnessProfile } from '../services/fitnessProfile';
import { feedback } from '../services/haptics';
import { isPregnant, MATERNAL_STATUSES, MaternalStatus } from '../services/nutritionModel';
import analytics from '../services/analytics';
import { AppScreenHeading } from './AppScreenHeading';
import { NavigationIconButton } from './NavigationIconButton';
import { AppModal as Modal } from './ui/AppModal';

/** Grossesse et allaitement : modifiable à tout moment, car la situation change en quelques mois. */
export function MaternalStatusCard({ profile, onChanged }: { profile: FitnessProfile; onChanged: (message: string) => void | Promise<void> }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (profile.sex === 'male') return null;
  const status = profile.maternalStatus ?? 'none';
  const choose = async (next: MaternalStatus) => {
    if (busy) return;
    if (next === status) { setVisible(false); return; }
    setBusy(true); setError(false);
    try {
      await AsyncStorage.setItem('maternalStatus', next);
      analytics.track('maternal_status_changed', { status: next });
      void feedback.success();
      setVisible(false);
      await onChanged('maternal.card.updated');
    } catch { void feedback.error(); setError(true); }
    finally { setBusy(false); }
  };
  return <View style={styles.card}>
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={appStyles.section}>{t('maternal.card.title')}</Text>
        <Text style={styles.value}>{t(`maternal.options.${status}`)}</Text>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${t('maternal.card.change')} : ${t('maternal.card.title')}`}
        onPress={() => { setError(false); setVisible(true); }} style={styles.change}>
        <Text style={appStyles.textAction}>{t('maternal.card.change')}</Text>
      </TouchableOpacity>
    </View>
    {status !== 'none' && <Text style={styles.note}>{t(`maternal.explanation.${status}`)}</Text>}
    {isPregnant(status) && (profile.goal === 'lose_weight' || profile.goal === 'gain_muscle') && <Text style={styles.note}>{t('maternal.card.pregnancyGoal')}</Text>}
    <Modal visible={visible} transparent onRequestClose={() => { if (!busy) setVisible(false); }}>
      <View style={[styles.overlay, { paddingTop: insets.top + 16, paddingBottom: Math.max(insets.bottom, 16) }]}>
        <ScrollView style={{ width: '100%', maxWidth: 420 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 16 }}>
          <View style={styles.modalCard}>
            <AppScreenHeading title={t('maternal.card.modalTitle')} action={<NavigationIconButton kind="close" accessibilityLabel={t('weightTracking.cancel')} disabled={busy} onPress={() => setVisible(false)} />} />
            <Text style={styles.note}>{t('maternal.question.subtitle')}</Text>
            {MATERNAL_STATUSES.map(option => {
              const selected = option === status;
              return <TouchableOpacity key={option} accessibilityRole="radio" accessibilityState={{ selected, disabled: busy }} disabled={busy}
                onPress={() => void choose(option)} style={[styles.option, selected && styles.optionSelected]}>
                <Text style={styles.optionText}>{t(`maternal.options.${option}`)}</Text>
                {selected && <Ionicons name="checkmark-circle" size={22} color={theme.ink} />}
              </TouchableOpacity>;
            })}
            {error && <Text accessibilityRole="alert" style={appStyles.error}>{t('weightTracking.saveError')}</Text>}
            <Text style={styles.note}>{t('fitnessOnboarding.interstitials.maternal.proof')}</Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  card: { ...appStyles.card, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  value: { marginTop: 4, fontFamily: 'CronosPro', fontSize: 16, lineHeight: 22, color: theme.ink },
  change: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  note: { marginTop: 12, fontFamily: 'CronosPro', fontSize: 15, lineHeight: 21, color: theme.muted },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  modalCard: { width: '100%', maxWidth: 420, borderRadius: theme.radius, padding: 20, backgroundColor: theme.background },
  option: { marginTop: 10, minHeight: 56, borderRadius: AppRadii.control, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  optionSelected: { borderColor: theme.ink, borderWidth: 2 },
  optionText: { flex: 1, fontFamily: 'CronosPro', fontSize: 16, lineHeight: 22, color: theme.ink },
});
