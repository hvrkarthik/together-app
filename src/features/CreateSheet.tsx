import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { useData } from '@/store/data';
import { useUi } from '@/store/ui';
import { colors, space } from '@/theme/tokens';
import { haptic } from '@/ui/haptics';
import { IconTile } from '@/ui/Primitives';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';

const OPTIONS = [
  { key: 'note', icon: 'StickyNote', color: 'blue' },
  { key: 'list', icon: 'ListChecks', color: 'green' },
  { key: 'expense', icon: 'ReceiptText', color: 'amber' },
  { key: 'scan', icon: 'ScanLine', color: 'teal' },
  { key: 'voice', icon: 'Mic', color: 'rose' },
  { key: 'space', icon: 'Users', color: 'slate' },
] as const;

/** The "+" sheet. Lives in the tab layout so it floats over whichever tab is showing. */
export function CreateSheet() {
  const t = useT();
  const router = useRouter();
  const open = useUi((s) => s.createOpen);
  const setOpen = useUi((s) => s.setCreateOpen);
  const createNote = useData((s) => s.createNote);

  const actions: Record<string, () => void | Promise<void>> = {
    note: async () => router.push(`/note/${await createNote({ kind: 'note', color: 'blue' })}`),
    list: async () => router.push(`/note/${await createNote({ kind: 'list', color: 'green' })}`),
    expense: () => router.push('/expense/new'),
    scan: () => router.push('/scan'),
    voice: () => router.push('/voice'),
    space: () => router.push('/space/new'),
  };

  function go(key: string) {
    haptic.light();
    setOpen(false);
    setTimeout(() => actions[key](), 220); // let the sheet finish closing first
  }

  return (
    <Sheet visible={open} onClose={() => setOpen(false)} title={t('create.title')}>
      <View style={styles.grid}>
        {OPTIONS.map((o) => (
          <Pressable key={o.key} onPress={() => go(o.key)} style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.surfaceAlt }]}>
            <IconTile name={o.icon} color={o.color} size={48} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{t(`create.options.${o.key}.title`)}</Text>
              <Text variant="small" tone="muted" numberOfLines={1}>
                {t(`create.options.${o.key}.body`)}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 2, paddingBottom: space.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: 16 },
});
