import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/lib/auth';
import { useReducedMotion } from '@/lib/motion';
import { configurePurchases } from '@/lib/purchases';
import { syncProgress } from '@/lib/sync';
import { useHydrated } from '@/store/hydration';
import { useProgress } from '@/store/progress';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { session, loading } = useAuth();
  const hydrated = useHydrated();
  const ready = hydrated && !loading;
  const userId = session?.user.id;
  const updatedAt = useProgress((s) => s.updatedAt);
  const reduced = useReducedMotion();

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
    <>
      <StatusBar style="dark" />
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
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}
