import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/cms';
import { useData } from '@/store/data';
import type { SpaceBundle } from '@/store/types';
import { space } from '@/theme/tokens';
import { Avatar, Row } from '@/ui/Primitives';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';

/**
 * Importing a shared space: merge (last-write-wins) and, for a brand-new space,
 * ask the user which member they are so "you" is correct on this device.
 */
export function useImportBundle() {
  const t = useT();
  const router = useRouter();
  const importBundle = useData((s) => s.importBundle);
  const claimMember = useData((s) => s.claimMember);
  const [pending, setPending] = useState<SpaceBundle | null>(null);

  const start = useCallback(
    async (bundle: SpaceBundle) => {
      const { spaceId, isNew } = await importBundle(bundle);
      if (isNew) setPending(bundle);
      else router.replace(`/space/${spaceId}`);
    },
    [importBundle, router],
  );

  const element = (
    <Sheet visible={!!pending} onClose={() => pending && (router.replace(`/space/${pending.space.id}`), setPending(null))} title={t('import.whoAreYou')}>
      <Text variant="body" tone="muted" style={{ marginBottom: space.lg }}>
        {t('import.whoAreYouBody', { name: pending?.space.name ?? '' })}
      </Text>
      <View style={{ backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' }}>
        {pending?.members.map((m, i) => (
          <Row
            key={m.id}
            title={m.name}
            trailing={<Avatar name={m.name} size={34} />}
            last={i === pending.members.length - 1}
            onPress={async () => {
              await claimMember(pending.space.id, m.id);
              const id = pending.space.id;
              setPending(null);
              router.replace(`/space/${id}`);
            }}
          />
        ))}
      </View>
    </Sheet>
  );

  return { start, element };
}
