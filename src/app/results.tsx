import { useLocalSearchParams } from 'expo-router';

import { MapResults } from '@/features/map/MapResults';

export default function Results() {
  const { category, q, urgent } = useLocalSearchParams<{ category?: string; q?: string; urgent?: string }>();
  return <MapResults showBack category={category} query={q} urgent={urgent === '1'} />;
}
