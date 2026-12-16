import React, { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppModal as Modal } from './ui/AppModal';
import { AppSpinner } from './ui/AppSpinner';
import { AppControl, AppRadii, AppTheme as theme, appStyles } from '../constants/AppTheme';
import { CONTENT_MAX_WIDTH } from '../constants/Layout';
import { activateReviewerAccess } from '../services/reviewerAccess';
import { disablePresentationMode, usePresentationMode } from '../services/presentationMode';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Called once the server has accepted the code. */
  onActivated: () => void | Promise<void>;
};

/** The only place where an access code is entered, whoever it belongs to. */
export function AccessCodeModal({ visible, onClose, onActivated }: Props) {
  const { t } = useTranslation();
  const presentationMode = usePresentationMode();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (visible) { setCode(''); setError(''); } }, [visible]);

  const close = () => { if (!busy) onClose(); };
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setError(''); setBusy(true);
    try { await action(); }
    catch { setError(t('accessCode.error')); }
    finally { setBusy(false); }
  };
  const submit = () => {
    if (!code.trim()) return;
    Keyboard.dismiss();
    void run(async () => {
      if (!await activateReviewerAccess(code)) { setError(t('accessCode.invalid')); return; }
      await onActivated();
    });
  };
  const leavePresentation = () => void run(async () => { await disablePresentationMode(); onClose(); });
  const disabled = busy || !code.trim();

  return <Modal visible={visible} transparent onRequestClose={close}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
      <View style={styles.card}>
        <Text style={appStyles.section}>{t('accessCode.title')}</Text>
        <Text style={appStyles.subtitle}>{t('accessCode.description')}</Text>
        <TextInput accessibilityLabel={t('accessCode.title')} placeholder={t('accessCode.placeholder')} placeholderTextColor={theme.muted}
          secureTextEntry autoCapitalize="none" autoCorrect={false} autoFocus returnKeyType="done" value={code} editable={!busy}
          onChangeText={value => { setCode(value); setError(''); }} onSubmitEditing={submit} style={appStyles.input} />
        {!!error && <Text accessibilityRole="alert" style={[appStyles.error, styles.error]}>{error}</Text>}
        <Pressable accessibilityRole="button" disabled={disabled} style={[appStyles.button, disabled && styles.disabled]} onPress={submit}>
          {busy ? <AppSpinner color={theme.onPrimary} /> : <Text style={appStyles.buttonText}>{t('accessCode.submit')}</Text>}
        </Pressable>
        {presentationMode && <Pressable accessibilityRole="button" disabled={busy} style={styles.action} onPress={leavePresentation}>
          <Text style={[appStyles.textAction, styles.centered]}>{t('accessCode.leavePresentation')}</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" disabled={busy} style={styles.action} onPress={close}><Text style={appStyles.textAction}>{t('common.cancel')}</Text></Pressable>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', padding: 24, gap: 14, backgroundColor: theme.background, borderRadius: AppRadii.card },
  error: { marginVertical: 0 },
  disabled: { opacity: AppControl.disabledOpacity },
  action: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  centered: { textAlign: 'center' },
});
