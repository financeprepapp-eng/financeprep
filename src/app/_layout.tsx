import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useEffect } from 'react';

import { AuthProvider, useAuth } from '@/lib/auth';
import { useReducedMotion } from '@/lib/motion';
import { configurePurchases } from '@/lib/purchases';
import { syncProgress } from '@/lib/sync';
import { useResolvedScheme } from '@/lib/theme';
import { useHydrated } from '@/store/hydration';
import { useProgress } from '@/store/progress';
import { applyScheme, colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { session, loading } = useAuth();
  const hydrated = useHydrated();
  const ready = hydrated && !loading;
  const userId = session?.user.id;
  const updatedAt = useProgress((s) => s.updatedAt);
  const reduced = useReducedMotion();
  const scheme = useResolvedScheme();
  // Swap the live palette before anything below renders; the keyed Fragment remounts the tree.
  applyScheme(scheme);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    if (ready) configurePurchases(userId ?? null);
  }, [ready, userId]);

  // Sync on sign-in and after every local change.
  useEffect(() => {
    if (ready && userId) syncProgress(userId);
  }, [ready, userId, updatedAt]);

  if (!ready) return null;

  return (
    <Fragment key={scheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          // Same slide on iOS and Android; no movement when the user asked to reduce motion.
          animation: reduced ? 'none' : 'slide_from_right',
        }}>
        <Stack.Screen name="lesson/[id]" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
      </Stack>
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
