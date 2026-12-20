import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useCmsList, useT } from '@/cms';
import { SpaceCard } from '@/features/cards';
import { useData } from '@/store/data';
import { space } from '@/theme/tokens';
import { Button, IconButton } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { Card, IconTile, Row, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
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
        <Card style={styles.intro}>
          <IconTile name="Users" color="blue" size={52} />
          <Text variant="title" center>
            {t('spaces.empty.title')}
          </Text>
          <Text variant="body" tone="muted" center>
            {t('spaces.empty.body')}
          </Text>
          <Button label={t('spaces.empty.cta')} icon="Plus" onPress={() => router.push('/space/new')} />
        </Card>
      )}

      <SectionHeader title={t('spaces.templatesTitle')} />
      <Card style={{ padding: 0 }}>
        {templates.map((tpl, i) => (
          <Row
            key={tpl.key}
            icon={tpl.icon}
            color={tpl.color}
            title={tpl.name}
            subtitle={tpl.hint}
            last={i === templates.length - 1}
            onPress={() => router.push({ pathname: '/space/new', params: { template: tpl.key } })}
          />
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { alignItems: 'center', gap: space.md, paddingVertical: space.xxl },
});
