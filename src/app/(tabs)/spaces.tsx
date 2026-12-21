import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useCmsList, useT } from '@/cms';
import { SpaceCard } from '@/features/cards';
import { useData } from '@/store/data';
import { colors, radius, space } from '@/theme/tokens';
import { Rings } from '@/ui/Art';
import { Button, IconButton } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { IconTile, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Tap } from '@/ui/Tap';
import { Text } from '@/ui/Text';

interface Template { key: string; icon: string; color: string; name: string; hint: string }

export default function SpacesTab() {
  const t = useT();
  const router = useRouter();
  const spaces = useData((s) => s.spaces);
  const templates = useCmsList<Template>('spaces.templates');

  return (
    <Screen>
      <Header
        large
        title={t('spaces.title')}
        subtitle={t('spaces.subtitle')}
        backLabel={t('common.back')}
        right={<IconButton icon="Plus" filled label={t('spaces.new')} onPress={() => router.push('/space/new')} />}
      />

      {spaces.length > 0 ? (
        <View style={{ gap: space.md }}>
          {spaces.map((s) => (
            <SpaceCard key={s.id} space={s} onPress={() => router.push(`/space/${s.id}`)} />
          ))}
        </View>
      ) : (
        <View style={styles.intro}>
          <View style={styles.introArt} pointerEvents="none">
            <Rings size={240} outline a="#FFFFFF" b="#FFFFFF" opacity={0.16} />
          </View>
          <Text variant="title" tone="inverse" style={{ maxWidth: 260 }}>
            {t('spaces.empty.title')}
          </Text>
          <Text variant="body" style={{ color: 'rgba(255,255,255,0.72)', maxWidth: 300, marginTop: 6, marginBottom: space.xl }}>
            {t('spaces.empty.body')}
          </Text>
          <Button label={t('spaces.empty.cta')} variant="brand" icon="Plus" onPress={() => router.push('/space/new')} />
        </View>
      )}

      <SectionHeader title={t('spaces.templatesTitle')} />
      <View style={styles.grid}>
        {templates.map((tpl) => (
          <Tap
            key={tpl.key}
            pressedScale={0.96}
            onPress={() => router.push({ pathname: '/space/new', params: { template: tpl.key } })}
            style={styles.tpl}
          >
            <IconTile name={tpl.icon} color={tpl.color} solid size={44} />
            <View style={{ marginTop: space.md }}>
              <Text variant="heading" numberOfLines={1}>
                {tpl.name}
              </Text>
              <Text variant="small" tone="muted" numberOfLines={2}>
                {tpl.hint}
              </Text>
            </View>
          </Tap>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { backgroundColor: colors.night, borderRadius: radius.xl, padding: 24, overflow: 'hidden' },
  introArt: { position: 'absolute', right: -70, top: -20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tpl: { width: '48%', backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, padding: space.lg, minHeight: 132, justifyContent: 'space-between' },
});
