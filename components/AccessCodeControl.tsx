import { usePathname } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { Accelerometer } from 'expo-sensors';
import { useTranslation } from 'react-i18next';
import { AccessCodeModal } from './AccessCodeModal';
import { subscribeAccessCodePrompt } from '../services/accessCodeTrigger';
import { createShakeDetector } from '../services/shakeGesture';

/** Opens the access code window on a shake, on every screen but the paywall, which has its own gestures. */
export function AccessCodeControl() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const opening = useRef(false);
  useEffect(() => subscribeAccessCodePrompt(() => {
    if (!__DEV__ || AppState.currentState !== 'active' || opening.current) return;
    opening.current = true; setVisible(true);
  }), []);
  useEffect(() => {
    if (__DEV__) return;
    if (pathname === '/paywall') return;
    let active = true;
    let subscription: ReturnType<typeof Accelerometer.addListener> | undefined;
    const detect = createShakeDetector();
    void Accelerometer.isAvailableAsync().then(available => {
      if (!available || !active) return;
      Accelerometer.setUpdateInterval(100);
      subscription = Accelerometer.addListener(sample => {
        if (AppState.currentState !== 'active' || opening.current || !detect(sample, Date.now())) return;
        opening.current = true; setVisible(true);
      });
    }).catch(() => undefined);
    return () => { active = false; subscription?.remove(); };
  }, [pathname]);
  const close = () => { opening.current = false; setVisible(false); };
  return <AccessCodeModal visible={visible} onClose={close} onActivated={() => {
    close();
    Alert.alert(t('accessCode.title'), t('accessCode.activated'));
  }} />;
}
