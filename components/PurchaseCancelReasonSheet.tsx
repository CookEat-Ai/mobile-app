import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppModal } from './ui/AppModal';
import { AppControl, AppTheme as theme, appStyles } from '../constants/AppTheme';
import { FORM_CONTENT_MAX_WIDTH } from '../constants/Layout';
import { contentColumn } from '../hooks/useResponsive';
import { feedback } from '../services/haptics';

/** Identifiants stables envoyés à l'analytics : ne pas les traduire ni les renommer. */
export const PURCHASE_CANCEL_REASONS = ['price', 'forget_to_cancel', 'not_convinced', 'other'] as const;
export type PurchaseCancelReason = (typeof PURCHASE_CANCEL_REASONS)[number];

type Props = {
  visible: boolean;
  /** `null` = question passée sans réponse. Appelé une seule fois par ouverture. */
  onAnswer: (reason: PurchaseCancelReason | null) => void;
  /** Feuille réellement refermée : seul moment sûr pour changer d'écran. */
  onDismiss: () => void;
};

/** Une seule question, facultative, après la fermeture de la feuille de paiement. */
export function PurchaseCancelReasonSheet({ visible, onAnswer, onDismiss }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const answered = useRef(false);

  useEffect(() => {
    if (visible) answered.current = false;
  }, [visible]);

  // Un double appui, ou un appui pendant l'animation de fermeture, ne doit pas
  // compter deux réponses.
  const answer = (reason: PurchaseCancelReason | null) => {
    if (answered.current) return;
    answered.current = true;
    if (reason) feedback.selection();
    onAnswer(reason);
  };
  const skip = () => answer(null);

  return (
    <AppModal visible={visible} transparent onRequestClose={skip} onDismiss={onDismiss}>
      <Pressable accessible={false} style={styles.overlay} onPress={skip}>
        {/* Absorbe les appuis sur la feuille pour qu'ils ne la ferment pas. */}
        <Pressable accessible={false} style={[appStyles.sheet, styles.sheet, { marginTop: insets.top + 16 }]} onPress={() => {}}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
            contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
          >
            <Text accessibilityRole="header" style={[appStyles.section, styles.centered]}>
              {t('paywall.cancelReason.title')}
            </Text>
            <Text style={[appStyles.subtitle, styles.centered, styles.subtitle]}>
              {t('paywall.cancelReason.subtitle')}
            </Text>
            {PURCHASE_CANCEL_REASONS.map((reason) => (
              <Pressable
                key={reason}
                accessibilityRole="button"
                style={({ pressed }) => [appStyles.secondaryButton, pressed && styles.pressed]}
                onPress={() => answer(reason)}
              >
                <Text style={[appStyles.secondaryButtonText, styles.reason]}>
                  {t(`paywall.cancelReason.options.${reason}`)}
                </Text>
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" style={styles.skip} onPress={skip}>
              <Text style={[appStyles.subtitle, styles.centered]}>{t('paywall.cancelReason.skip')}</Text>
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { flexShrink: 1 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { ...contentColumn(FORM_CONTENT_MAX_WIDTH), paddingHorizontal: 24, paddingTop: 28, gap: 10 },
  centered: { textAlign: 'center' },
  subtitle: { marginBottom: 8 },
  reason: { flexShrink: 1, textAlign: 'center' },
  pressed: { borderColor: theme.yellow, backgroundColor: theme.yellowSoft },
  skip: { minHeight: AppControl.size, alignItems: 'center', justifyContent: 'center' },
});
