import React, { useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { useT } from '@/cms';
import { useData } from '@/store/data';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { Badge, Card, Row, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';

/** react-native-nfc-manager has no web build; load lazily. */
function nfc() {
  return require('react-native-nfc-manager') as typeof import('react-native-nfc-manager');
}

interface Target { key: string; icon: string; color: string; title: string; subtitle: string; url: string }

export default function NfcScreen() {
  const t = useT();
  const { notes, spaces } = useData();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [writing, setWriting] = useState<Target | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return setSupported(false);
    (async () => {
      try {
        const { default: NfcManager } = nfc();
        const ok = await NfcManager.isSupported();
        if (ok) await NfcManager.start();
        setSupported(ok);
      } catch {
        setSupported(false);
      }
    })();
  }, []);

  const targets: Target[] = [
    { key: 'remote', icon: 'Tv', color: 'slate', title: t('nfc.targets.remote'), subtitle: t('nfc.targets.remoteHint'), url: 'together://remote' },
    { key: 'expenses', icon: 'Wallet', color: 'amber', title: t('nfc.targets.expenses'), subtitle: t('nfc.targets.expensesHint'), url: 'together://expenses' },
    ...spaces.map((s) => ({ key: `s${s.id}`, icon: s.icon, color: s.color, title: s.name, subtitle: t('nfc.targets.space'), url: `together://space/${s.id}` })),
    ...notes.filter((n) => !n.locked).slice(0, 15).map((n) => ({ key: `n${n.id}`, icon: n.kind === 'list' ? 'ListChecks' : 'StickyNote', color: n.color, title: n.title || t('notes.untitled'), subtitle: t(n.kind === 'list' ? 'nfc.targets.list' : 'nfc.targets.note'), url: `together://note/${n.id}` })),
  ];

  async function write(target: Target) {
    setWriting(target);
    const { default: NfcManager, NfcTech, Ndef } = nfc();
    try {
      await NfcManager.requestTechnology(NfcTech.Ndef);
      const bytes = Ndef.encodeMessage([Ndef.uriRecord(target.url)]);
      if (!bytes) throw new Error('encode');
      await NfcManager.ndefHandler.writeNdefMessage(bytes);
      setWriting(null);
      Alert.alert(t('nfc.success.title'), t('nfc.success.body'));
    } catch {
      setWriting(null);
    } finally {
      NfcManager.cancelTechnologyRequest().catch(() => {});
    }
  }

  return (
    <Screen>
      <Header title={t('nfc.title')} back backLabel={t('common.back')} />
      <Text variant="body" tone="muted">{t('nfc.intro')}</Text>

      {supported === false ? (
        <Card style={{ marginTop: space.lg, gap: space.sm }}>
          <Badge label={t('nfc.unsupported.badge')} tone="warning" />
          <Text variant="body" tone="muted">{t('nfc.unsupported.body')}</Text>
        </Card>
      ) : (
        <>
          <SectionHeader title={t('nfc.pick')} />
          <Card style={{ padding: 0 }}>
            {targets.map((tg, i) => (
              <Row key={tg.key} icon={tg.icon} color={tg.color} title={tg.title} subtitle={tg.subtitle} last={i === targets.length - 1} onPress={() => write(tg)} />
            ))}
          </Card>
          <SectionHeader title={t('nfc.ideas.title')} />
          <Card style={{ padding: 0 }}>
            {(['fridge', 'desk', 'kitchen', 'car', 'tv', 'bed'] as const).map((k, i, arr) => (
              <Row key={k} title={t(`nfc.ideas.${k}.where`)} subtitle={t(`nfc.ideas.${k}.what`)} last={i === arr.length - 1} />
            ))}
          </Card>
        </>
      )}

      <Sheet visible={!!writing} onClose={() => { nfc().default.cancelTechnologyRequest().catch(() => {}); setWriting(null); }} title={t('nfc.writing.title')}>
        <Text variant="body" tone="muted" style={{ marginBottom: space.lg }}>{t('nfc.writing.body', { name: writing?.title ?? '' })}</Text>
        <Button label={t('common.cancel')} variant="secondary" onPress={() => { nfc().default.cancelTechnologyRequest().catch(() => {}); setWriting(null); }} />
        <View style={{ height: space.sm }} />
      </Sheet>
    </Screen>
  );
}
