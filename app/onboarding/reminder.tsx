import { AppTheme as designTheme } from '../../constants/AppTheme';
import { CREATOR_PROMO_CODES_ENABLED } from '../../config/storeCompliance';
import { NavigationIconButton } from '../../components/NavigationIconButton';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  View,
  Platform,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { CONTENT_MAX_WIDTH, ONBOARDING_CTA_BOTTOM_GAP, rw } from '../../constants/Layout';
import { contentColumn } from '../../hooks/useResponsive';
import { useCameraInset } from '../../hooks/useSheetHeaderInset';
import { OnboardingScrollView } from '../../components/onboarding/OnboardingScrollView';
import { TrialTimeline } from '../../components/onboarding/TrialTimeline';
import { useTranslation } from 'react-i18next';
import analytics from '../../services/analytics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSubscription } from '../../hooks/useSubscription';
import revenueCatService from '../../config/revenuecat';
import { useOnboardingTrialEligibility } from '../../hooks/useOnboardingTrialEligibility';
import {
  requestTrialReminderIntent,
} from '../../services/trialReminder';
import {
  TrialConversionFooter,
  TRIAL_CONVERSION_FOOTER_RESERVED_HEIGHT,
} from '../../components/onboarding/TrialConversionFooter';

const CONTENT_PADDING = 24;

export default function ReminderScreen() {
  const insets = useSafeAreaInsets();
  const cameraInset = useCameraInset(CONTENT_MAX_WIDTH, CONTENT_PADDING);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const [hasShownPaywall, setHasShownPaywall] = useState(false);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const { loadSubscriptionStatus } = useSubscription();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ source?: string }>();
  const trial = useOnboardingTrialEligibility();
  const trialDays = trial.status === 'eligible' ? trial.days : null;
  const hasFreeTrial = Boolean(trialDays);
  // Un code promo ouvre une autre offre : ne pas annoncer le prix standard.
  const [hasPromoPrice, setHasPromoPrice] = useState(CREATOR_PROMO_CODES_ENABLED);
  useFocusEffect(
    useCallback(() => {
      if (!CREATOR_PROMO_CODES_ENABLED) return;
      let active = true;
      void AsyncStorage.getItem('pending_promo_discount')
        .then((value) => { if (active) setHasPromoPrice(Boolean(value)); })
        .catch(() => undefined);
      return () => { active = false; };
    }, [])
  );
  const reminderDay = Math.max(1, Math.ceil((trial.days ?? 7) / 2));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  useEffect(() => {
    if (trial.loading) return;
    analytics.track('onboarding_reminder_viewed', {
      trial_eligibility: trial.status,
      trial_days: trial.days,
    });
  }, [trial.days, trial.loading, trial.status]);

  const handlePaywallReturn = useCallback(async () => {
    // Recharger le statut pour vérifier si l'utilisateur s'est abonné
    await loadSubscriptionStatus();

    // Vérifier directement via le service pour être sûr d'avoir la donnée fraîche
    const status = await revenueCatService.getSubscriptionStatus();

    if (status.isSubscribed) {
      await analytics.completeOnboarding({
        source: params.source || 'onboarding_reminder',
        completion_method: 'subscription',
      });
      router.replace('/(tabs)' as any);
    }
  }, [loadSubscriptionStatus, params.source]);

  useFocusEffect(
    useCallback(() => {
      if (hasShownPaywall) {
        setHasShownPaywall(false);
        void handlePaywallReturn();
      }
    }, [handlePaywallReturn, hasShownPaywall])
  );

  const openPaywall = async () => {
    setHasShownPaywall(true);

    // `reminder` est devenu le passage obligé vers le paywall d'onboarding, pour
    // toutes les branches. L'appelant transmet donc sa propre source (la branche
    // import a la sienne) ; à défaut on retombe sur la variante, ce qui couvre
    // les parcours qui arrivent encore ici sans paramètre.
    const variant = await analytics.getOnboardingVariant();
    const source =
      (Array.isArray(params.source) ? params.source[0] : params.source) ||
      `onboarding_variant_${variant.toLowerCase()}`;

    const pendingDiscount = CREATOR_PROMO_CODES_ENABLED ? await AsyncStorage.getItem('pending_promo_discount') : null;
    if (pendingDiscount) {
      router.push({
        pathname: '/paywall',
        params: {
          source,
          initialState: 'PROMO_DISCOUNTED',
          promoDiscount: pendingDiscount,
        },
      });
    } else {
      router.push({ pathname: '/paywall', params: { source } });
    }
  };

  const handleEnableReminder = async () => {
    if (isRequestingPermission) return;
    setIsRequestingPermission(true);
    try {
      await requestTrialReminderIntent();
      await openPaywall();
    } finally {
      setIsRequestingPermission(false);
    }
  };

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <NavigationIconButton
          accessibilityRole="button"
          accessibilityLabel={t('onboarding.reminder.backButton')}
          hitSlop={10}
          style={styles.backButton}
          onPress={handleBack}
        />
      </View>

      <OnboardingScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom:
              TRIAL_CONVERSION_FOOTER_RESERVED_HEIGHT
              + insets.bottom
              + ONBOARDING_CTA_BOTTOM_GAP,
          },
        ]}
      >
        {trial.loading ? null : (
          <Animated.View
            style={[
              styles.hero,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Text accessibilityRole="header" style={[styles.title, { marginRight: cameraInset }]}>
              {trialDays
                ? t('onboarding.reminder.timeline.title', { count: trialDays })
                : t('onboarding.offerTrial.includedTitle')}
            </Text>

            {trialDays ? (
              <>
                <TrialTimeline
                  trialDays={trialDays}
                  reminderDay={reminderDay}
                  product={hasPromoPrice ? null : trial.package?.product ?? null}
                />
                <Text style={styles.permissionNote}>
                  {t('onboarding.reminder.permissionNote')}
                </Text>
              </>
            ) : (
              // Sans essai confirmé par le store, ne rien promettre de gratuit.
              <Text style={styles.subtitle}>{t('onboarding.offerTrial.standardSubtitle')}</Text>
            )}
          </Animated.View>
        )}
      </OnboardingScrollView>

      <Animated.View
        style={[
          styles.bottomDock,
          { bottom: insets.bottom, opacity: fadeAnim },
        ]}
      >
        <View style={styles.bottomSection}>
          <TrialConversionFooter
            reassurance={trial.loading
              ? null
              : t(hasFreeTrial ? 'paywall.noPaymentDueNow' : 'onboarding.offerTrial.standardReassurance')}
            primaryLabel={t(hasFreeTrial ? 'onboarding.offerTrial.seeTrial' : 'onboarding.offerTrial.standardButton')}
            onPrimaryPress={hasFreeTrial ? handleEnableReminder : openPaywall}
            loading={trial.loading || isRequestingPermission}
          />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: designTheme.cream,
  },
  scroll: { flex: 1 },
  content: {
    flexGrow: 1,
    ...contentColumn(),
    paddingHorizontal: CONTENT_PADDING,
    justifyContent: 'center',
  },
  header: {
    ...contentColumn(),
    height: 52,
    paddingHorizontal: CONTENT_PADDING,
    justifyContent: 'center',
  },
  backButton: {
    width: 44,
    height: 44,
    marginLeft: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    width: '100%',
    alignItems: 'center',
  },
  title: {
    fontSize: Math.min(rw(0.09), 38),
    color: Colors.light.text,
    textAlign: 'center',
    lineHeight: Math.min(rw(0.095), 42),
    paddingHorizontal: 4,
    ...Platform.select({
      ios: { fontFamily: 'Degular' },
      android: { fontFamily: 'Degular' },
    }),
  },
  subtitle: {
    marginTop: 14,
    maxWidth: 380,
    fontSize: Math.min(rw(0.044), 18),
    lineHeight: Math.min(rw(0.058), 24),
    color: Colors.light.textSecondary,
    textAlign: 'center',
    fontFamily: 'CronosPro',
  },
  permissionNote: {
    marginTop: 10,
    color: '#858589',
    fontFamily: 'CronosPro',
    fontSize: Math.min(rw(0.034), 14),
    lineHeight: Math.min(rw(0.044), 18),
    textAlign: 'center',
  },
  bottomDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: designTheme.cream,
  },
  bottomSection: {
    ...contentColumn(),
    paddingHorizontal: CONTENT_PADDING,
    alignItems: 'center',
  },
});
