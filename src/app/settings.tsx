import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, Switch, View } from 'react-native';

import { useCmsStore, useT } from '@/cms';
import { authenticate, biometricsAvailable } from '@/lib/auth';
import { CURRENCIES } from '@/lib/money';
import { useSettings } from '@/store/settings';
import { colors, space } from '@/theme/tokens';
import { Header } from '@/ui/Header';
import { Card, Chip, Field, Row, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';

export default function Settings() {
  const t = useT();
  const router = useRouter();
  const s = useSettings();
  const cms = useCmsStore();
  const [bio, setBio] = useState(false);
  const [name, setName] = useState(s.myName);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMsg, setRefreshMsg] = useState('');

  useEffect(() => {
    biometricsAvailable().then(setBio);
  }, []);

  async function toggleLock(v: boolean) {
    if (v) {
      if (!bio) return Alert.alert(t('settings.lock.unavailableTitle'), t('settings.lock.unavailableBody'));
      const ok = await authenticate(t('lock.enablePrompt'), t('common.cancel'));
      if (!ok) return;
    }
    s.set('appLock', v);
  }

  async function refresh() {
    setRefreshing(true);
    const changed = await cms.refresh();
    setRefreshing(false);
    setRefreshMsg(changed ? t('settings.content.updated') : t('settings.content.upToDate'));
  }

  const sw = (value: boolean, onValueChange: (v: boolean) => void) => (
    <Switch value={value} onValueChange={onValueChange} trackColor={{ true: colors.brand, false: '#D9D9D5' }} thumbColor="#fff" {...({ activeThumbColor: '#fff' } as object)} />
  );

  return (
    <Screen keyboard>
      <Header title={t('settings.title')} back backLabel={t('common.back')} />

      <SectionHeader title={t('settings.profile')} />
      <Card style={{ gap: space.md }}>
        <Field label={t('settings.name')} value={name} onChangeText={setName} onEndEditing={() => s.set('myName', name.trim())} placeholder={t('onboarding.name.placeholder')} autoCapitalize="words" />
        <Text variant="smallStrong" tone="muted">{t('settings.currency')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {CURRENCIES.map((c) => (
            <Chip key={c.code} label={`${c.symbol} ${c.code}`} selected={s.currency === c.code} onPress={() => s.set('currency', c.code)} />
          ))}
        </View>
      </Card>

      <SectionHeader title={t('settings.privacy')} />
      <Card style={{ padding: 0 }}>
        <Row icon="Fingerprint" color="blue" solid title={t('settings.lock.title')} subtitle={t('settings.lock.body')} trailing={sw(s.appLock, toggleLock)} />
        <Row icon="Vibrate" color="amber" solid title={t('settings.shake.title')} subtitle={t('settings.shake.body')} trailing={sw(s.shakeToUndo, (v) => s.set('shakeToUndo', v))} last />
      </Card>

      <SectionHeader title={t('settings.content.title')} />
      <Card style={{ gap: space.md }}>
        <Text variant="body" tone="muted">{t('settings.content.body')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="small" tone="muted">{t('settings.content.version', { version: cms.doc.version, source: t(`settings.content.sources.${cms.source}`) })}</Text>
          <Button label={t('settings.content.refresh')} icon="RefreshCw" small variant="soft" loading={refreshing} onPress={refresh} />
        </View>
        {refreshMsg ? <Text variant="small" tone="success">{refreshMsg}</Text> : null}
      </Card>

      <SectionHeader title={t('settings.about')} />
      <Card style={{ padding: 0 }}>
        <Row icon="Info" color="slate" title={t('settings.version')} trailing={<Text variant="body" tone="muted">{Constants.expoConfig?.version ?? '1.0.0'}</Text>} />
        <Row icon="ShieldCheck" color="green" title={t('settings.privacyPolicy')} onPress={() => Linking.openURL(t('settings.privacyUrl'))} />
        <Row icon="Sparkles" color="rose" title={t('settings.tour')} onPress={() => { s.set('onboarded', false).then(() => router.replace('/onboarding')); }} last />
      </Card>
      <Text variant="small" tone="faint" center style={{ marginTop: space.xl }}>{t('settings.footer')}</Text>
    </Screen>
  );
}
