import { Redirect } from 'expo-router';

import { useAuth } from '@/lib/auth';
import { useProgress } from '@/store/progress';

export default function Index() {
  const { session } = useAuth();
  const onboarded = useProgress((s) => s.onboarded);
  const guest = useProgress((s) => s.guest);

  if (!onboarded && !session) return <Redirect href="/welcome" />;
  if (!onboarded) return <Redirect href="/onboarding" />;
  if (!session && !guest) return <Redirect href="/sign-up" />;
  return <Redirect href="/learn" />;
}
