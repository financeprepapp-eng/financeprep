import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useEffect } from 'react';
import { AppState } from 'react-native';

import { PreviewSwitcher } from '@/components/PreviewSwitcher';
import { checkAgeSignal, useAgeSignal } from '@/lib/ageSignal';
import { AuthProvider, useAuth } from '@/lib/auth';
import { useReducedMotion } from '@/lib/motion';
import { configurePurchases, refreshAccess } from '@/lib/purchases';
import { syncProgress } from '@/lib/sync';
import { useResolvedScheme, useThemeStore } from '@/lib/theme';
import { useHydrated } from '@/store/hydration';
import { useProgress } from '@/store/progress';
import { applyTheme, colors } from '@/theme';
import { FONT_FILES } from '@/theme/fonts';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { session, loading } = useAuth();
  const hydrated = useHydrated();
  // A font that fails to load must not block the app: text then uses the system font.
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  const ready = hydrated && !loading && (fontsLoaded || !!fontError);
  const userId = session?.user.id;
  const ageSignal = useAgeSignal((s) => s.state);
  const updatedAt = useProgress((s) => s.updatedAt);
  const reduced = useReducedMotion();
  const scheme = useResolvedScheme();
  const palette = useThemeStore((s) => s.palette);
  // Swap the live palette before anything below renders; the keyed Fragment remounts the tree.
  applyTheme(scheme, palette);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    if (ready) checkAgeSignal();
  }, [ready]);

  // Below the minimum age the app stops syncing and stays away from RevenueCat.
  useEffect(() => {
    if (ready && ageSignal !== 'checking') configurePurchases(ageSignal === 'ok' ? (userId ?? null) : null);
  }, [ready, userId, ageSignal]);

  // Back in the app: the sprint may have ended, been refunded or been approved meanwhile.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refreshAccess();
    });
    return () => sub.remove();
  }, []);

  // Sync on sign-in and after every local change.
  useEffect(() => {
    if (ready && userId && ageSignal === 'ok') syncProgress(userId);
  }, [ready, userId, updatedAt, ageSignal]);

  if (!ready) return null;

  return (
    <Fragment key={`${scheme}-${palette}`}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animationDuration: 320,
          // Same slide on iOS and Android; no movement when the user asked to reduce motion.
          animation: reduced ? 'none' : 'slide_from_right',
        }}>
        <Stack.Screen
          name="lesson/[id]"
          options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: reduced ? 'none' : 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="arena/[quiz]"
          options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: reduced ? 'none' : 'slide_from_bottom' }}
        />
        <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
        <Stack.Screen name="onboarding" options={{ animation: reduced ? 'none' : 'fade_from_bottom' }} />
      </Stack>
      <PreviewSwitcher />
    </Fragment>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}
