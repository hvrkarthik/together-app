import * as Clipboard from 'expo-clipboard';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/cms';
import { useImportBundle } from '@/features/ImportFlow';
import { recognizeText } from '@/lib/ocr';
import { imagesToPdf } from '@/lib/pdf';
import { classifyScan, guessMerchant, guessReceiptTotal, ScanResult } from '@/lib/scanParse';
import { decodeBundle, shareFileUri, shareText } from '@/lib/sharing';
import { useData } from '@/store/data';
import { useDraft } from '@/store/draft';
import { colors, radius, space } from '@/theme/tokens';
import { Button, IconButton } from '@/ui/Button';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';

type Mode = 'code' | 'text' | 'doc' | 'bill';
const MODES: Mode[] = ['code', 'text', 'doc'];

export default function Scan() {
  const t = useT();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: Mode }>();
  const [perm, requestPerm] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [mode, setMode] = useState<Mode>(params.mode ?? 'code');
  const [torch, setTorch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [pages, setPages] = useState<string[]>([]);
  const locked = useRef(false);
  const createNote = useData((s) => s.createNote);
  const setDraft = useDraft((s) => s.setExpense);
  const importer = useImportBundle();

  const fromForm = params.mode === 'bill';

  function onCode(raw: string) {
    if (locked.current) return;
    locked.current = true;
    haptic.success();
    setResult(classifyScan(raw));
  }

  function closeResult() {
    setResult(null);
    locked.current = false;
  }

  async function handleImage(uri: string) {
    setBusy(true);
    try {
      if (mode === 'doc') {
        setPages((p) => [...p, uri]);
        haptic.success();
        return;
      }
      const text = await recognizeText(uri);
      if (text === null) {
        setResult({ kind: 'text', raw: '', fields: { error: 'unsupported' } });
      } else if (!text) {
        setResult({ kind: 'text', raw: '', fields: { error: 'empty' } });
      } else {
        haptic.success();
        setResult({ kind: 'text', raw: text, fields: { ocr: '1' } });
      }
    } finally {
      setBusy(false);
    }
  }

  async function capture() {
    if (!camera.current || busy) return;
    const pic = await camera.current.takePictureAsync({ quality: 0.85, skipProcessing: false });
    if (pic?.uri) await handleImage(pic.uri);
  }

  async function pickFromGallery() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (!res.canceled && res.assets[0]) await handleImage(res.assets[0].uri);
  }

  async function exportPdf() {
    setBusy(true);
    try {
      const uri = await imagesToPdf(pages);
      setPages([]);
      await shareFileUri(uri, t('scan.pdfReady'));
    } finally {
      setBusy(false);
    }
  }

  async function saveAsNote(text: string, kind: 'note' | 'list' = 'note') {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const id = await createNote({
      kind,
      color: 'teal',
      title: lines[0]?.slice(0, 60) ?? '',
      body: kind === 'note' ? text : '',
      items: kind === 'list' ? lines : undefined,
    });
    setResult(null);
    router.replace(`/note/${id}`);
  }

  if (!perm) return <View style={styles.dark} />;
  if (!perm.granted) {
    return (
      <SafeAreaView style={styles.permWrap}>
        <View style={styles.permIcon}>
          <Icon name="Camera" size={30} color={colors.primary} />
        </View>
        <Text variant="title" center>{t('scan.permission.title')}</Text>
        <Text variant="body" tone="muted" center style={{ maxWidth: 300 }}>{t('scan.permission.body')}</Text>
        <Button label={t('scan.permission.allow')} onPress={requestPerm} style={{ marginTop: space.lg, alignSelf: 'center' }} />
        <Button label={t('common.close')} variant="ghost" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const r = result;
  const bundle = r?.kind === 'together' ? decodeBundle(r.raw) : null;
  const total = r?.fields?.ocr ? guessReceiptTotal(r.raw) : null;

  return (
    <View style={styles.dark}>
      <CameraView
        ref={camera}
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39', 'upc_a', 'upc_e', 'pdf417', 'datamatrix'] }}
        onBarcodeScanned={mode === 'code' && !result ? ({ data }) => onCode(data) : undefined}
      />

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.top}>
          <IconButton icon="X" label={t('common.close')} onPress={() => router.back()} filled />
          <Text variant="smallStrong" tone="inverse" style={styles.hintPill}>
            {t(`scan.hint.${mode === 'bill' ? 'text' : mode}`)}
          </Text>
          <IconButton icon={torch ? 'Flashlight' : 'FlashlightOff'} label={t('scan.torch')} onPress={() => setTorch((v) => !v)} filled tone={torch ? 'primary' : 'ink'} />
        </View>

        {mode === 'code' ? (
          <View style={styles.frameWrap} pointerEvents="none">
            <View style={styles.frame}>
              {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
                <View key={c} style={[styles.corner, styles[c]]} />
              ))}
            </View>
          </View>
        ) : (
          <View style={{ flex: 1 }} pointerEvents="none" />
        )}

        <View style={styles.bottom}>
          {pages.length > 0 ? (
            <View style={styles.pagesBar}>
              <Text variant="smallStrong" tone="inverse">{t('scan.pages', { count: pages.length })}</Text>
              <Button label={t('scan.makePdf')} small icon="FileDown" onPress={exportPdf} loading={busy} />
            </View>
          ) : null}
          <View style={styles.modes}>
            {MODES.map((m) => (
              <Pressable key={m} onPress={() => { setMode(m); locked.current = false; }} style={[styles.modeItem, (mode === m || (mode === 'bill' && m === 'text')) && styles.modeActive]}>
                <Text variant="smallStrong" style={{ color: mode === m || (mode === 'bill' && m === 'text') ? colors.ink : '#fff' }}>{t(`scan.modes.${m}`)}</Text>
              </Pressable>
            ))}
          </View>
          {mode !== 'code' ? (
            <View style={styles.shutterRow}>
              <IconButton icon="Image" label={t('scan.gallery')} onPress={pickFromGallery} filled />
              <Pressable accessibilityLabel={t('scan.capture')} onPress={capture} style={styles.shutterOuter}>
                {busy ? <ActivityIndicator color={colors.primary} /> : <View style={styles.shutterInner} />}
              </Pressable>
              <View style={{ width: 40 }} />
            </View>
          ) : null}
        </View>
      </SafeAreaView>

      <Sheet visible={!!r} onClose={closeResult} title={r ? t(`scan.result.${r.fields?.error ? 'noText' : r.kind}`) : undefined}>
        {r ? (
          <View style={{ gap: space.md }}>
            {r.fields?.error ? (
              <Text variant="body" tone="muted">{t(r.fields.error === 'unsupported' ? 'scan.result.ocrUnsupported' : 'scan.result.noTextBody')}</Text>
            ) : (
              <View style={styles.rawBox}>
                <Text variant="body" numberOfLines={r.kind === 'text' ? 10 : 4} selectable>
                  {r.kind === 'wifi' ? `${r.fields?.ssid}${r.fields?.password ? `\n${t('scan.result.password')}: ${r.fields.password}` : ''}` : r.kind === 'contact' ? Object.values(r.fields ?? {}).join('\n') : r.kind === 'together' ? (bundle ? bundle.space.name : t('scan.result.togetherInvalid')) : r.raw}
                </Text>
              </View>
            )}

            <View style={styles.actions}>
              {r.kind === 'together' && bundle ? (
                <Button label={t('scan.actions.import')} icon="Download" full onPress={() => { setResult(null); importer.start(bundle); }} />
              ) : null}
              {r.kind === 'url' ? <Button label={t('scan.actions.open')} icon="ExternalLink" full onPress={() => Linking.openURL(r.raw)} /> : null}
              {r.kind === 'phone' || r.kind === 'email' ? <Button label={t('scan.actions.open')} icon="ExternalLink" full onPress={() => Linking.openURL(r.raw)} /> : null}
              {r.kind === 'wifi' && r.fields?.password ? <Button label={t('scan.actions.copyPassword')} icon="Copy" full onPress={() => Clipboard.setStringAsync(r.fields!.password)} /> : null}

              {r.kind !== 'together' && !r.fields?.error ? (
                <>
                  <Button label={t('scan.actions.toNote')} icon="StickyNote" variant="secondary" full onPress={() => saveAsNote(r.raw)} />
                  {r.kind === 'text' ? <Button label={t('scan.actions.toList')} icon="ListChecks" variant="secondary" full onPress={() => saveAsNote(r.raw, 'list')} /> : null}
                  {r.kind === 'text' && r.fields?.ocr ? (
                    <Button
                      label={total ? t('scan.actions.toExpenseAmount', { amount: total }) : t('scan.actions.toExpense')}
                      icon="ReceiptText"
                      variant={mode === 'bill' ? 'primary' : 'secondary'}
                      full
                      onPress={() => {
                        setDraft({ amount: total ? String(total) : '', title: guessMerchant(r.raw) });
                        setResult(null);
                        if (fromForm) router.back();
                        else router.replace('/expense/new');
                      }}
                    />
                  ) : null}
                  {r.kind === 'text' && r.fields?.ocr ? (
                    <View style={{ flexDirection: 'row', gap: space.sm }}>
                      <Button label={t('scan.actions.translate')} icon="Languages" variant="soft" style={{ flex: 1 }} onPress={() => Linking.openURL(`https://translate.google.com/?sl=auto&op=translate&text=${encodeURIComponent(r.raw.slice(0, 1500))}`)} />
                      <Button label={t('scan.actions.copy')} icon="Copy" variant="soft" style={{ flex: 1 }} onPress={() => Clipboard.setStringAsync(r.raw)} />
                    </View>
                  ) : (
                    <View style={{ flexDirection: 'row', gap: space.sm }}>
                      <Button label={t('scan.actions.copy')} icon="Copy" variant="soft" style={{ flex: 1 }} onPress={() => Clipboard.setStringAsync(r.raw)} />
                      <Button label={t('scan.actions.share')} icon="Share2" variant="soft" style={{ flex: 1 }} onPress={() => shareText(r.raw)} />
                    </View>
                  )}
                </>
              ) : null}
              <Button label={t('scan.actions.again')} variant="ghost" full onPress={closeResult} />
            </View>
          </View>
        ) : null}
      </Sheet>
      {importer.element}
    </View>
  );
}

const styles = StyleSheet.create({
  dark: { flex: 1, backgroundColor: '#000' },
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'space-between' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingTop: space.sm },
  hintPill: { backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, overflow: 'hidden' },
  frameWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frame: { width: 250, height: 250 },
  corner: { position: 'absolute', width: 38, height: 38, borderColor: '#fff', borderRadius: 6 },
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  bottom: { gap: space.lg, paddingBottom: space.lg, alignItems: 'center' },
  modes: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: radius.pill, padding: 4, gap: 2 },
  modeItem: { paddingHorizontal: 18, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  modeActive: { backgroundColor: '#fff' },
  shutterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch', paddingHorizontal: space.xxl },
  shutterOuter: { width: 74, height: 74, borderRadius: 37, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff' },
  pagesBar: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: radius.pill, paddingLeft: 16, paddingRight: 6, paddingVertical: 6 },
  permWrap: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xxl },
  permIcon: { width: 72, height: 72, borderRadius: 24, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  rawBox: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  actions: { gap: space.sm },
});
