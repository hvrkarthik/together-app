import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/cms';
import { useImportBundle } from '@/features/ImportFlow';
import { decodeBundle, readTextFile } from '@/lib/sharing';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { Card, Field, IconTile } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

export default function ImportScreen() {
  const t = useT();
  const router = useRouter();
  const importer = useImportBundle();
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  async function run(raw: string) {
    const bundle = decodeBundle(raw.trim());
    if (!bundle) return setError(t('import.invalid'));
    setError('');
    await importer.start(bundle);
  }

  async function pickFile() {
    const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, type: '*/*' });
    if (res.canceled) return;
    run(await readTextFile(res.assets[0].uri));
  }

  return (
    <Screen keyboard>
      <Header title={t('import.title')} back backLabel={t('common.back')} />
      <Card style={{ gap: space.md, marginBottom: space.lg }}>
        <IconTile name="QrCode" color="blue" size={44} />
        <Text variant="heading">{t('import.scanTitle')}</Text>
        <Text variant="body" tone="muted">{t('import.scanBody')}</Text>
        <Button label={t('import.scanCta')} icon="ScanLine" onPress={() => router.push('/scan')} />
      </Card>
      <Card style={{ gap: space.md }}>
        <IconTile name="FileUp" color="green" size={44} />
        <Text variant="heading">{t('import.fileTitle')}</Text>
        <Text variant="body" tone="muted">{t('import.fileBody')}</Text>
        <Button label={t('import.fileCta')} icon="FolderOpen" variant="secondary" onPress={pickFile} />
        <View style={{ height: 1 }} />
        <Field label={t('import.pasteLabel')} value={text} onChangeText={(v) => { setText(v); setError(''); }} placeholder="TGR1:{…}" multiline error={error} autoCapitalize="none" autoCorrect={false} />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button label={t('import.paste')} icon="ClipboardPaste" variant="soft" style={{ flex: 1 }} onPress={async () => setText(await Clipboard.getStringAsync())} />
          <Button label={t('import.go')} icon="Check" style={{ flex: 1 }} disabled={!text.trim()} onPress={() => run(text)} />
        </View>
      </Card>
      {importer.element}
    </Screen>
  );
}
