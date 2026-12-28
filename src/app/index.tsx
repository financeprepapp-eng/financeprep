import { Redirect } from 'expo-router';

import { useAuth } from '@/lib/auth';
import { useProgress } from '@/store/progress';

export default function Index() {
  const { session } = useAuth();
  const onboarded = useProgress((s) => s.onboarded);
  const guest = useProgress((s) => s.guest);
  const known = useProgress((s) => !!s.ownerId && !s.signedOut);

  if (!onboarded && !session) return <Redirect href="/welcome" />;
  if (!onboarded) return <Redirect href="/onboarding" />;
  // A device that belongs to an account stays in the app while the session is still loading (offline start).
  if (!session && !guest && !known) return <Redirect href="/sign-up" />;
  return <Redirect href="/learn" />;
}
