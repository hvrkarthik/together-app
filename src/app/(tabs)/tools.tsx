import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useCmsFlag, useT } from '@/cms';
import { colors, radius, space } from '@/theme/tokens';
import { Svg, Path, Circle } from '@/ui/Art';
import { Header } from '@/ui/Header';
import { Icon } from '@/ui/Icon';
import { Badge, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Tap } from '@/ui/Tap';
import { Text } from '@/ui/Text';

interface Tool { key: string; icon: string; route: string; group: 'capture' | 'share' | 'device' }

const TOOLS: Tool[] = [
  { key: 'scanner', icon: 'ScanLine', route: '/scan', group: 'capture' },
  { key: 'voice', icon: 'Mic', route: '/voice', group: 'capture' },
  { key: 'expenses', icon: 'Wallet', route: '/expenses', group: 'capture' },
  { key: 'nearby', icon: 'Radio', route: '/nearby', group: 'share' },
  { key: 'import', icon: 'Download', route: '/import', group: 'share' },
  { key: 'remote', icon: 'Tv', route: '/remote', group: 'device' },
  { key: 'nfc', icon: 'Nfc', route: '/nfc', group: 'device' },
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
                    <View style={styles.finder} pointerEvents="none">
                      <Svg width={120} height={120} viewBox="0 0 120 120">
                        <Path d="M10 36V18a8 8 0 0 1 8-8h18M84 10h18a8 8 0 0 1 8 8v18M110 84v18a8 8 0 0 1-8 8H84M36 110H18a8 8 0 0 1-8-8V84" stroke="#FFC21A" strokeWidth="8" strokeLinecap="round" fill="none" />
                        <Circle cx="60" cy="60" r="6" fill="#FFC21A" />
                      </Svg>
                    </View>
                  ) : null}
                  <View style={[styles.icon, featured && { backgroundColor: colors.brand }]}>
                    <Icon name={tool.icon} size={22} color={colors.ink} strokeWidth={2.2} />
                  </View>
                  <View style={{ marginTop: featured ? space.xl : space.lg, maxWidth: featured ? '58%' : undefined }}>
                    <Text variant="heading" tone={featured ? 'inverse' : 'ink'}>
                      {t(`tools.items.${tool.key}.title`)}
                    </Text>
                    <Text variant="small" numberOfLines={2} style={{ color: featured ? 'rgba(255,255,255,0.72)' : colors.inkMuted }}>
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
  tile: { width: '48%', backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, padding: space.lg, minHeight: 146 },
  featured: { width: '100%', backgroundColor: colors.night, minHeight: 176, overflow: 'hidden' },
  finder: { position: 'absolute', right: 14, top: 14 },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
