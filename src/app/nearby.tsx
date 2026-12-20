import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { useT } from '@/cms';
import { ShareSpaceSheet } from '@/features/ShareSpaceSheet';
import { shareFileUri } from '@/lib/sharing';
import { useData } from '@/store/data';
import { colors, radius, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { Card, Chip, Field, IconTile, SectionHeader } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');

export default function Nearby() {
  const t = useT();
  const router = useRouter();
  const spaces = useData((s) => s.spaces);
  const [spaceId, setSpaceId] = useState<string | null>(null);
  const [ssid, setSsid] = useState('');
  const [pass, setPass] = useState('');
  const [sec, setSec] = useState<'WPA' | 'nopass'>('WPA');

  async function sendFiles() {
    const res = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true, type: '*/*' });
    if (res.canceled) return;
    await shareFileUri(res.assets[0].uri, t('nearby.files.title'));
  }

  const wifi = ssid ? `WIFI:T:${sec};S:${esc(ssid)};${sec === 'WPA' ? `P:${esc(pass)};` : ''};` : '';

  return (
    <Screen keyboard>
      <Header title={t('nearby.title')} back backLabel={t('common.back')} />
      <Text variant="body" tone="muted" style={{ marginBottom: space.md }}>{t('nearby.intro')}</Text>

      <SectionHeader title={t('nearby.send')} />
      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <IconTile name="Users" color="blue" size={44} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{t('nearby.space.title')}</Text>
            <Text variant="small" tone="muted">{t('nearby.space.body')}</Text>
          </View>
        </View>
        {spaces.length === 0 ? (
          <Text variant="small" tone="faint">{t('nearby.space.none')}</Text>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {spaces.map((s) => <Chip key={s.id} label={s.name} icon={s.icon} onPress={() => setSpaceId(s.id)} />)}
          </View>
        )}
      </Card>

      <Card style={{ gap: space.md, marginTop: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <IconTile name="FileUp" color="green" size={44} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{t('nearby.files.title')}</Text>
            <Text variant="small" tone="muted">{t('nearby.files.body')}</Text>
          </View>
        </View>
        <Button label={t('nearby.files.cta')} icon="Send" variant="secondary" onPress={sendFiles} />
      </Card>

      <Card style={{ gap: space.md, marginTop: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <IconTile name="Wifi" color="teal" size={44} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{t('nearby.wifi.title')}</Text>
            <Text variant="small" tone="muted">{t('nearby.wifi.body')}</Text>
          </View>
        </View>
        <Field value={ssid} onChangeText={setSsid} placeholder={t('nearby.wifi.ssid')} autoCapitalize="none" />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Chip label={t('nearby.wifi.wpa')} selected={sec === 'WPA'} onPress={() => setSec('WPA')} />
          <Chip label={t('nearby.wifi.open')} selected={sec === 'nopass'} onPress={() => setSec('nopass')} />
        </View>
        {sec === 'WPA' ? <Field value={pass} onChangeText={setPass} placeholder={t('nearby.wifi.password')} autoCapitalize="none" secureTextEntry /> : null}
        {wifi ? (
          <View style={{ alignItems: 'center', padding: 14, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, alignSelf: 'center' }}>
            <QRCode value={wifi} size={180} />
          </View>
        ) : null}
      </Card>

      <SectionHeader title={t('nearby.receive')} />
      <Card style={{ gap: space.md }}>
        <Text variant="body" tone="muted">{t('nearby.receiveBody')}</Text>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button label={t('nearby.scan')} icon="ScanLine" style={{ flex: 1 }} onPress={() => router.push('/scan')} />
          <Button label={t('nearby.importFile')} icon="FolderOpen" variant="secondary" style={{ flex: 1 }} onPress={() => router.push('/import')} />
        </View>
      </Card>

      <View style={{ marginTop: space.xl }}>
        <Text variant="small" tone="faint" center>{t('nearby.roadmap')}</Text>
      </View>

      {spaceId ? <ShareSpaceSheet spaceId={spaceId} visible onClose={() => setSpaceId(null)} /> : null}
    </Screen>
  );
}
