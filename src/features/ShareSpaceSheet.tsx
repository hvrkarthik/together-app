import * as Clipboard from 'expo-clipboard';
import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { useT } from '@/cms';
import { encodeBundle, fitsInQr, shareBundleFile } from '@/lib/sharing';
import { useData } from '@/store/data';
import { colors, radius, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';

export function ShareSpaceSheet({ spaceId, visible, onClose }: { spaceId: string; visible: boolean; onClose: () => void }) {
  const t = useT();
  const buildBundle = useData((s) => s.buildBundle);
  const [copied, setCopied] = useState(false);
  const bundle = useMemo(() => (visible ? buildBundle(spaceId) : null), [visible, buildBundle, spaceId]);
  const encoded = useMemo(() => (bundle ? encodeBundle(bundle) : ''), [bundle]);
  const canQr = !!encoded && fitsInQr(encoded);

  return (
    <Sheet visible={visible} onClose={onClose} title={t('share.title')}>
      <Text variant="body" tone="muted" style={{ marginBottom: space.lg }}>
        {t('share.body')}
      </Text>
      <View style={styles.qrWrap}>
        {canQr ? (
          <View style={styles.qrBox}>
            <QRCode value={encoded} size={200} color={colors.ink} backgroundColor="#fff" ecl="L" />
          </View>
        ) : (
          <Text variant="small" tone="muted" center style={{ maxWidth: 260 }}>
            {t('share.tooLarge')}
          </Text>
        )}
      </View>
      <View style={{ gap: space.sm, marginTop: space.lg }}>
        <Button
          label={t('share.sendFile')}
          icon="Send"
          onPress={async () => {
            if (!bundle) return;
            const ok = await shareBundleFile(bundle, t('share.title'));
            if (!ok) Alert.alert(t('share.unavailable'));
          }}
        />
        <Button
          label={copied ? t('share.copied') : t('share.copy')}
          icon={copied ? 'Check' : 'Copy'}
          variant="secondary"
          onPress={async () => {
            await Clipboard.setStringAsync(encoded);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        />
      </View>
      <Text variant="small" tone="faint" center style={{ marginTop: space.md }}>
        {t('share.privacy')}
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  qrWrap: { alignItems: 'center', justifyContent: 'center', minHeight: 120 },
  qrBox: { padding: 14, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});
