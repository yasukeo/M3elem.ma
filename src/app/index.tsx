import { Redirect } from 'expo-router';

import { PRO_HOME } from '@/lib/routes';
import { useAuth } from '@/stores/auth';
import { useSettings } from '@/stores/settings';

export default function Index() {
  const hasOnboarded = useSettings((s) => s.hasOnboarded);
  const mode = useSettings((s) => s.mode);
  const signedIn = useAuth((s) => s.status === 'signedIn');
  if (!hasOnboarded) return <Redirect href="/welcome" />;
  // Pros reopen the app where they left it; the pro layout checks they still own a listing.
  if (mode === 'pro' && signedIn) return <Redirect href={PRO_HOME} />;
  return <Redirect href="/(tabs)" />;
}
