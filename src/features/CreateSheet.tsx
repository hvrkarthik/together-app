import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/cms';
import { useData } from '@/store/data';
import { useUi } from '@/store/ui';
import { space } from '@/theme/tokens';
import { haptic } from '@/ui/haptics';
import { IconTile } from '@/ui/Primitives';
import { Sheet } from '@/ui/Sheet';
import { Tap } from '@/ui/Tap';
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
          <Tap key={o.key} onPress={() => go(o.key)} pressedScale={0.98} style={styles.item}>
            <IconTile name={o.icon} color={o.color} solid size={52} />
            <View style={{ flex: 1 }}>
              <Text variant="heading">{t(`create.options.${o.key}.title`)}</Text>
              <Text variant="small" tone="muted" numberOfLines={1}>
                {t(`create.options.${o.key}.body`)}
              </Text>
            </View>
          </Tap>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 2, paddingBottom: space.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: 10 },
});
