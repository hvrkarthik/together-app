import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/cms';
import { CreateSheet } from '@/features/CreateSheet';
import { useUi } from '@/store/ui';
import { colors, shadow } from '@/theme/tokens';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
import { Tap } from '@/ui/Tap';
import { Text } from '@/ui/Text';

const TABS = [
  { name: 'index', key: 'home', icon: 'House' },
  { name: 'notes', key: 'notes', icon: 'NotebookPen' },
  { name: 'create', key: 'create', icon: 'Plus' },
  { name: 'spaces', key: 'spaces', icon: 'Users' },
  { name: 'tools', key: 'tools', icon: 'LayoutGrid' },
] as const;

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {TABS.map((tab, i) => {
        const focused = state.index === i;
        const label = t(`tabs.${tab.key}`);
        if (tab.key === 'create') {
          return (
            <View key={tab.name} style={styles.centerSlot}>
              <Tap
                accessibilityRole="button"
                accessibilityLabel={label}
                silent
                pressedScale={0.92}
                onPress={() => {
                  haptic.light();
                  useUi.getState().setCreateOpen(true);
                }}
                style={styles.fab}
              >
                <Icon name="Plus" size={28} color={colors.brand} strokeWidth={2.8} />
              </Tap>
            </View>
          );
        }
        return (
          <Tap
            key={tab.name}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            pressedScale={0.9}
            onPress={() => {
              if (!focused) navigateToTab(state.routes[i].key);
            }}
            style={styles.item}
          >
            <Icon name={tab.icon} size={24} color={focused ? colors.ink : colors.inkFaint} strokeWidth={focused ? 2.5 : 1.8} />
            <Text variant="caption" style={{ color: focused ? colors.ink : colors.inkFaint, fontFamily: focused ? 'Inter_600SemiBold' : 'Inter_500Medium' }}>
              {label}
            </Text>
            <View style={[styles.dot, focused && { backgroundColor: colors.brand }]} />
          </Tap>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <>
      <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="notes" />
        <Tabs.Screen name="create" />
        <Tabs.Screen name="spaces" />
        <Tabs.Screen name="tools" />
      </Tabs>
      <CreateSheet />
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  item: { flex: 1, alignItems: 'center', gap: 2, paddingTop: 2 },
  dot: { width: 18, height: 4, borderRadius: 2, backgroundColor: 'transparent', marginTop: 2 },
  centerSlot: { flex: 1, alignItems: 'center' },
  fab: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    borderBottomWidth: 4,
    borderBottomColor: '#6A6A66',
    ...shadow.raised,
  },
});
