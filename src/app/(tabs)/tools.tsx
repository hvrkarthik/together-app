import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useCmsFlag, useT } from '@/cms';
import { colors, radius, shadow, space } from '@/theme/tokens';
import { Path, Sheen, Svg } from '@/ui/Art';
import { Header } from '@/ui/Header';
import { Icon } from '@/ui/Icon';
import { Badge, IconTile, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Tap } from '@/ui/Tap';
import { Text } from '@/ui/Text';

interface Tool { key: string; icon: string; route: string; color: string; group: 'capture' | 'share' | 'device' }

const TOOLS: Tool[] = [
  { key: 'scanner', icon: 'ScanLine', route: '/scan', color: 'amber', group: 'capture' },
  { key: 'voice', icon: 'Mic', route: '/voice', color: 'rose', group: 'capture' },
  { key: 'expenses', icon: 'Wallet', route: '/expenses', color: 'green', group: 'capture' },
  { key: 'nearby', icon: 'Radio', route: '/nearby', color: 'teal', group: 'share' },
  { key: 'import', icon: 'Download', route: '/import', color: 'blue', group: 'share' },
  { key: 'remote', icon: 'Tv', route: '/remote', color: 'slate', group: 'device' },
  { key: 'nfc', icon: 'Nfc', route: '/nfc', color: 'blue', group: 'device' },
];

export default function ToolsTab() {
  const t = useT();
  const router = useRouter();
  const remoteOn = useCmsFlag('flags.remote');
  const nfcOn = useCmsFlag('flags.nfc');
  const enabled = (k: string) => (k === 'remote' ? remoteOn : k === 'nfc' ? nfcOn : true);

  return (
    <Screen>
      <Header large title={t('tools.title')} subtitle={t('tools.subtitle')} backLabel={t('common.back')} />
      {(['capture', 'share', 'device'] as const).map((group) => (
        <View key={group}>
          <SectionHeader title={t(`tools.groups.${group}`)} />
          <View style={styles.grid}>
            {TOOLS.filter((x) => x.group === group && enabled(x.key)).map((tool) => {
              const badge = t(`tools.items.${tool.key}.badge`);
              const featured = tool.key === 'scanner';
              return (
                <Tap
                  key={tool.key}
                  onPress={() => router.push(tool.route as never)}
                  pressedScale={0.97}
                  style={[styles.tile, featured && styles.featured]}
                >
                  {featured ? (
                    <>
                      <View style={StyleSheet.absoluteFill} pointerEvents="none">
                        <Sheen width={520} height={200} tint="#FFFFFF" shade={colors.accent} />
                      </View>
                      <View style={styles.finder} pointerEvents="none">
                        <Svg width={132} height={132} viewBox="0 0 120 120">
                          <Path d="M10 36V18a8 8 0 0 1 8-8h18M84 10h18a8 8 0 0 1 8 8v18M110 84v18a8 8 0 0 1-8 8H84M36 110H18a8 8 0 0 1-8-8V84" stroke={colors.heroLine} strokeWidth="5" strokeLinecap="round" fill="none" />
                          <Path d="M20 60h80" stroke={colors.brand} strokeWidth="4" strokeLinecap="round" />
                        </Svg>
                      </View>
                    </>
                  ) : null}
                  <IconTile name={tool.icon} color={tool.color} size={44} solid={featured} />
                  <View style={{ marginTop: featured ? space.xl : space.lg, maxWidth: featured ? '62%' : undefined }}>
                    <Text variant="heading">
                      {t(`tools.items.${tool.key}.title`)}
                    </Text>
                    <Text variant="small" numberOfLines={2} style={{ color: colors.inkMuted }}>
                      {t(`tools.items.${tool.key}.body`)}
                    </Text>
                    {badge ? (
                      <View style={{ marginTop: space.sm }}>
                        <Badge label={badge} tone="brand" />
                      </View>
                    ) : null}
                  </View>
                </Tap>
              );
            })}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    minHeight: 150,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card,
  },
  featured: { width: '100%', backgroundColor: colors.hero, borderColor: colors.heroLine, minHeight: 168, overflow: 'hidden' },
  finder: { position: 'absolute', right: 16, top: 18 },
});
