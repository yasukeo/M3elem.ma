import { router } from 'expo-router';
import { ArrowRight, Check, ChevronLeft, Minus, Plus, ShieldCheck } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, IconButton, PressableScale, showToast, Text, TextField } from '@/components/ui';
import { appConfig } from '@/config/app';
import { areas } from '@/data/mock/areas';
import { categories } from '@/data/mock/categories';
import { serviceCatalog } from '@/data/mock/services';
import { useBecomePro } from '@/data/queries';
import type { SpokenLanguage } from '@/data/types';
import { LANGUAGE_META } from '@/i18n/languages';
import { useL10n } from '@/i18n/useL10n';
import { useAuth } from '@/stores/auth';
import { saveSettings } from '@/stores/settings';
import { colors, fontFamily, radii, screenPadding, shadows, space } from '@/theme';
import { PRO_HOME } from '@/lib/routes';

const SPOKEN: SpokenLanguage[] = ['darija', 'tamazight', 'ar', 'fr', 'en', 'es'];
const TRADES = categories.filter((c) => c.type === 'service');

type ServiceDraft = { key: string; enabled: boolean; price: string };

function Pill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      haptic
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={[styles.pill, selected ? styles.pillOn : null]}
    >
      <Text variant="smallStrong" weight={600} color={selected ? 'white' : 'ink'}>
        {label}
      </Text>
    </PressableScale>
  );
}

function Stepper({ label, value, onChange, step, min, max, format }: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step: number;
  min: number;
  max: number;
  format: (v: number) => string;
}) {
  return (
    <View style={styles.stepperRow}>
      <Text variant="bodyStrong" weight={600} style={styles.flex}>
        {label}
      </Text>
      <View style={styles.stepper}>
        <IconButton icon={Minus} label="-" variant="outline" size={40} onPress={() => onChange(Math.max(min, value - step))} />
        <Text variant="h3" weight={800} ltr style={styles.stepValue} align="center">
          {format(value)}
        </Text>
        <IconButton icon={Plus} label="+" variant="outline" size={40} onPress={() => onChange(Math.min(max, value + step))} />
      </View>
    </View>
  );
}

export default function BecomePro() {
  const l = useL10n();
  const signedIn = useAuth((s) => s.status === 'signedIn');
  const create = useBecomePro();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [trade, setTrade] = useState(TRADES[0]?.slug ?? 'plombier');
  const [area, setArea] = useState('agdal');
  const [years, setYears] = useState(3);
  const [languages, setLanguages] = useState<SpokenLanguage[]>(['darija', 'ar', 'fr']);
  const [travelFee, setTravelFee] = useState(50);
  const [bio, setBio] = useState('');
  const [drafts, setDrafts] = useState<Record<string, ServiceDraft[]>>({});
  const [tried, setTried] = useState(false);

  const templates = useMemo(() => serviceCatalog[trade] ?? [], [trade]);
  const services: ServiceDraft[] = drafts[trade] ?? templates.map((t) => ({ key: t.key, enabled: true, price: String(t.basePrice) }));
  const setService = (key: string, patch: Partial<ServiceDraft>) =>
    setDrafts((d) => ({ ...d, [trade]: services.map((s) => (s.key === key ? { ...s, ...patch } : s)) }));

  const chosen = services
    .filter((s) => s.enabled && Number(s.price) > 0)
    .map((s) => {
      const tpl = templates.find((t) => t.key === s.key);
      return tpl ? { name: tpl.name, durationMin: tpl.durationMin, durationMax: tpl.durationMax, priceFrom: Math.round(Number(s.price)) } : null;
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);
  const valid = firstName.trim().length > 0 && lastName.trim().length > 0 && chosen.length > 0;

  const languageLabel = (lang: SpokenLanguage) =>
    lang === 'darija' || lang === 'tamazight' ? l.t(`spokenLanguages.${lang}`) : LANGUAGE_META[lang].native;

  const submit = async () => {
    setTried(true);
    if (!signedIn) {
      showToast(l.t('proMode.signInFirst'));
      router.push({ pathname: '/auth/phone', params: { next: 'back' } });
      return;
    }
    if (!valid) {
      showToast(l.t('proMode.required'));
      return;
    }
    try {
      await create.mutateAsync({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        fullNameAr: nameAr.trim(),
        categorySlug: trade,
        areaKey: area,
        yearsExperience: years,
        languages,
        travelFee,
        bio: bio.trim(),
        services: chosen,
      });
      await saveSettings({ mode: 'pro' });
      showToast(l.t('proMode.created'));
      router.replace(PRO_HOME);
    } catch {
      showToast(l.t('proMode.error'));
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <IconButton icon={ChevronLeft} label={l.t('common.back')} directional size={48} onPress={() => router.back()} />
        </View>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text variant="title" accessibilityRole="header">
            {l.t('proMode.becomeTitle', { app: appConfig.name })}
          </Text>
          <Text variant="body" color="muted">
            {l.t('proMode.becomeSubtitle')}
          </Text>

          <View style={styles.row}>
            <View style={styles.flex}>
              <TextField label={l.t('proMode.firstName')} value={firstName} onChangeText={setFirstName} maxLength={40} error={tried && !firstName.trim()} />
            </View>
            <View style={styles.flex}>
              <TextField label={l.t('proMode.lastName')} value={lastName} onChangeText={setLastName} maxLength={40} error={tried && !lastName.trim()} />
            </View>
          </View>
          <TextField label={l.t('proMode.nameAr')} value={nameAr} onChangeText={setNameAr} maxLength={60} />

          <Section title={l.t('proMode.trade')}>
            <View style={styles.wrap}>
              {TRADES.map((c) => (
                <Pill key={c.slug} label={l.tr(c.name)} selected={trade === c.slug} onPress={() => setTrade(c.slug)} />
              ))}
            </View>
          </Section>

          <Section title={l.t('proMode.area')}>
            <View style={styles.wrap}>
              {areas.map((a) => (
                <Pill key={a.key} label={l.tr(a.name)} selected={area === a.key} onPress={() => setArea(a.key)} />
              ))}
            </View>
          </Section>

          <Section title={l.t('proMode.languages')}>
            <View style={styles.wrap}>
              {SPOKEN.map((lang) => (
                <Pill
                  key={lang}
                  label={languageLabel(lang)}
                  selected={languages.includes(lang)}
                  onPress={() => setLanguages((ls) => (ls.includes(lang) ? ls.filter((x) => x !== lang) : [...ls, lang]))}
                />
              ))}
            </View>
          </Section>

          <View style={styles.card}>
            <Stepper label={l.t('proMode.years')} value={years} onChange={setYears} step={1} min={0} max={60} format={(v) => String(v)} />
            <View style={styles.divider} />
            <Stepper label={l.t('proMode.travelFee')} value={travelFee} onChange={setTravelFee} step={10} min={0} max={300} format={(v) => String(v)} />
          </View>

          <Section title={l.t('proMode.services')} hint={l.t('proMode.servicesHint')}>
            <View style={styles.card}>
              {services.map((s, i) => {
                const tpl = templates.find((t) => t.key === s.key);
                if (!tpl) return null;
                return (
                  <View key={s.key}>
                    {i > 0 ? <View style={styles.divider} /> : null}
                    <View style={styles.service}>
                      <PressableScale
                        onPress={() => setService(s.key, { enabled: !s.enabled })}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: s.enabled }}
                        accessibilityLabel={l.tr(tpl.name)}
                        style={[styles.check, s.enabled ? styles.checkOn : null]}
                      >
                        {s.enabled ? <Icon icon={Check} size={16} color="white" strokeWidth={3} /> : null}
                      </PressableScale>
                      <View style={styles.flex}>
                        <Text variant="bodyStrong" weight={600} color={s.enabled ? 'ink' : 'subtle'}>
                          {l.tr(tpl.name)}
                        </Text>
                        <Text variant="label" color="muted" weight={500}>
                          {l.duration(tpl.durationMin, tpl.durationMax)}
                        </Text>
                      </View>
                      <View style={[styles.priceBox, !s.enabled && styles.priceOff]}>
                        <Text variant="label" color="muted">
                          {l.t('proMode.priceFrom')}
                        </Text>
                        <TextInput
                          value={s.price}
                          onChangeText={(v) => setService(s.key, { price: v.replace(/\D/g, '').slice(0, 6) })}
                          editable={s.enabled}
                          keyboardType="number-pad"
                          accessibilityLabel={`${l.tr(tpl.name)} ${l.t('proMode.priceFrom')}`}
                          style={[styles.priceInput, { fontFamily: fontFamily('latin', 700) }]}
                        />
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </Section>

          <TextField label={l.t('proMode.bio')} value={bio} onChangeText={setBio} placeholder={l.t('proMode.bioPlaceholder')} multiline maxLength={600} />

          <View style={styles.note}>
            <Icon icon={ShieldCheck} size={20} color="primary" />
            <Text variant="small" color="muted" style={styles.flex}>
              {l.t('proMode.verificationNote')}
            </Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button label={l.t('proMode.submit')} iconEnd={ArrowRight} onPress={() => void submit()} loading={create.isPending} fullWidth />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text variant="h3" weight={800}>
          {title}
        </Text>
        {hint ? (
          <Text variant="label" color="muted" weight={500}>
            {hint}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { paddingHorizontal: screenPadding - 4, paddingTop: space.sm },
  scroll: { paddingHorizontal: screenPadding, paddingTop: space.md, paddingBottom: space.xxxl, gap: space.lg },
  row: { flexDirection: 'row', gap: space.md, marginTop: space.sm },
  section: { gap: space.md, marginTop: space.sm },
  sectionHead: { gap: 2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pill: {
    minHeight: 44,
    paddingHorizontal: space.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  card: { backgroundColor: colors.card, borderRadius: radii.card, overflow: 'hidden' },
  divider: { height: 1.5, backgroundColor: colors.background, marginHorizontal: space.lg },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stepValue: { minWidth: 48 },
  service: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  priceBox: { alignItems: 'flex-end' },
  priceOff: { opacity: 0.4 },
  priceInput: {
    minWidth: 80,
    height: 42,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
    paddingVertical: 0,
    paddingHorizontal: space.md,
    fontSize: 16,
    color: colors.ink,
    textAlign: 'right',
  },
  note: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start', padding: space.lg, borderRadius: radii.card, backgroundColor: colors.primaryTint },
  footer: { paddingHorizontal: screenPadding, paddingTop: space.lg, paddingBottom: space.sm, borderTopLeftRadius: radii.hero, borderTopRightRadius: radii.hero, backgroundColor: colors.card, ...shadows.dock },
});
