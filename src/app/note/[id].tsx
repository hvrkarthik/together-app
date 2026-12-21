import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/cms';
import { AudioChip, FileChip, ImageThumb } from '@/features/AttachmentViews';
import { ReminderSheet } from '@/features/ReminderSheet';
import { authenticate } from '@/lib/auth';
import { formatAgo, formatWhen } from '@/lib/dates';
import { persistFile } from '@/lib/files';
import { cancelReminder, scheduleReminder } from '@/lib/reminders';
import { shareText } from '@/lib/sharing';
import { useShake } from '@/lib/useShake';
import { useData } from '@/store/data';
import { useSettings } from '@/store/settings';
import type { Item, Version } from '@/store/types';
import { colors, palette, paletteFor, radius, space, type } from '@/theme/tokens';
import { IconButton } from '@/ui/Button';
import { haptic } from '@/ui/haptics';
import { Icon } from '@/ui/Icon';
import { Checkbox, Row } from '@/ui/Primitives';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';

export default function NoteEditor() {
  const t = useT();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const shake = useSettings((s) => s.shakeToUndo);
  const note = data.notes.find((n) => n.id === id);
  const items = useMemo(() => data.items.filter((i) => i.noteId === id).sort((a, b) => a.position - b.position), [data.items, id]);
  const attachments = data.attachments.filter((a) => a.noteId === id);

  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');
  const [unlocked, setUnlocked] = useState(!note?.locked);
  const [sheet, setSheet] = useState<null | 'more' | 'color' | 'reminder' | 'history'>(null);
  const [versions, setVersions] = useState<Version[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [newItem, setNewItem] = useState('');
  const history = useRef<{ title: string; body: string }[]>([]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // Biometric gate for locked notes.
  useEffect(() => {
    if (note?.locked && !unlocked) {
      authenticate(t('lock.notePromptShort'), t('common.cancel')).then((ok) => (ok ? setUnlocked(true) : router.back()));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced autosave of title/body; remembers previous states for shake-to-undo.
  const flush = useCallback(() => {
    if (!note) return;
    if (note.title !== title || note.body !== body) {
      history.current.push({ title: note.title, body: note.body });
      if (history.current.length > 20) history.current.shift();
      data.updateNote(note.id, { title, body });
    }
  }, [note, title, body, data]);

  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, 600);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [title, body]); // eslint-disable-line react-hooks/exhaustive-deps

  // On leave: flush, snapshot a version, drop truly empty notes.
  const latest = useRef({ flush, id });
  latest.current = { flush, id };
  useEffect(() => {
    return () => {
      latest.current.flush();
      const st = useData.getState();
      const n = st.notes.find((x) => x.id === latest.current.id);
      if (!n) return;
      const its = st.items.filter((i) => i.noteId === n.id && i.text.trim());
      const atts = st.attachments.filter((a) => a.noteId === n.id);
      if (!n.title.trim() && !n.body.trim() && its.length === 0 && atts.length === 0 && !n.reminderAt) {
        st.deleteNote(n.id);
      } else {
        st.saveVersion(n.id);
      }
      Speech.stop();
    };
  }, []);

  useShake(() => {
    const prev = history.current.pop();
    if (!prev) return;
    haptic.warn();
    setTitle(prev.title);
    setBody(prev.body);
    data.updateNote(id, { title: prev.title, body: prev.body });
  }, shake && unlocked);

  if (!note) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.bar}>
          <IconButton icon="ArrowLeft" filled label={t('common.back')} onPress={() => router.back()} />
        </View>
        <View style={styles.center}>
          <Text variant="heading">{t('notes.notFound')}</Text>
        </View>
      </SafeAreaView>
    );
  }
  if (!unlocked) return <SafeAreaView style={styles.root} />;

  const p = paletteFor(note.color);
  const space_ = note.spaceId ? data.spaces.find((s) => s.id === note.spaceId) : null;
  const open = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);

  async function addItem() {
    const text = newItem.trim();
    if (!text) return;
    setNewItem('');
    await data.addItem(note!.id, text);
    haptic.light();
    setTimeout(() => addRef.current?.focus(), 30);
  }

  async function setReminder(at: number | null) {
    setSheet(null);
    await cancelReminder(note!.reminderNotifId);
    if (at === null) return data.updateNote(note!.id, { reminderAt: null, reminderNotifId: null });
    const notifId = await scheduleReminder(note!.id, title || note!.title, at);
    if (!notifId) Alert.alert(t('reminder.noPermission.title'), t('reminder.noPermission.body'));
    await data.updateNote(note!.id, { reminderAt: at, reminderNotifId: notifId });
  }

  async function pickImage(camera: boolean) {
    const res = camera
      ? await (async () => {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          return perm.granted ? ImagePicker.launchCameraAsync({ quality: 0.8 }) : null;
        })()
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true });
    if (!res || res.canceled) return;
    for (const a of res.assets) {
      await data.addAttachment(note!.id, 'image', persistFile(a.uri, a.fileName ?? 'photo.jpg'), a.fileName ?? 'photo');
    }
  }

  async function pickFile() {
    const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: true });
    if (res.canceled) return;
    for (const a of res.assets) await data.addAttachment(note!.id, 'file', persistFile(a.uri, a.name), a.name);
  }

  function readAloud() {
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    const text = [title, note!.kind === 'list' ? items.map((i) => i.text).join('. ') : body].filter(Boolean).join('. ');
    if (!text) return;
    setSpeaking(true);
    Speech.speak(text, { onDone: () => setSpeaking(false), onStopped: () => setSpeaking(false), onError: () => setSpeaking(false) });
  }

  async function toggleLock() {
    if (!note!.locked) {
      const ok = await authenticate(t('lock.noteSetPrompt'), t('common.cancel'));
      if (!ok) return;
    }
    await data.updateNote(note!.id, { locked: !note!.locked });
    setSheet(null);
  }

  function share() {
    const text =
      note!.kind === 'list'
        ? `${title}\n${items.map((i) => `${i.done ? '☑' : '☐'} ${i.text}`).join('\n')}`
        : `${title}\n\n${body}`;
    setSheet(null);
    shareText(text.trim(), title);
  }

  async function openHistory() {
    await data.saveVersion(note!.id);
    setVersions(await data.listVersions(note!.id));
    setSheet('history');
  }

  function confirmDelete() {
    setSheet(null);
    Alert.alert(t('notes.delete.title'), t('notes.delete.body'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await cancelReminder(note!.reminderNotifId);
          await data.deleteNote(note!.id);
          router.back();
        },
      },
    ]);
  }

  function convert() {
    setSheet(null);
    if (note!.kind === 'note') {
      const lines = body.split('\n').map((l) => l.trim()).filter(Boolean);
      data.updateNote(note!.id, { kind: 'list', body: '' });
      setBody('');
      data.replaceItems(note!.id, lines.map((text) => ({ text, done: false })));
    } else {
      const text = items.map((i) => i.text).join('\n');
      data.updateNote(note!.id, { kind: 'note', body: text });
      setBody(text);
      data.replaceItems(note!.id, []);
    }
  }

  const images = attachments.filter((a) => a.kind === 'image');
  const others = attachments.filter((a) => a.kind !== 'image');

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.bar}>
        <IconButton icon="ArrowLeft" filled label={t('common.back')} onPress={() => router.back()} />
        <View style={{ flex: 1 }} />
        {note.reminderAt ? (
          <Pressable onPress={() => setSheet('reminder')} style={styles.reminderPill}>
            <Icon name="Bell" size={13} color={note.reminderAt < Date.now() ? colors.danger : colors.accent} />
            <Text variant="caption" tone={note.reminderAt < Date.now() ? 'danger' : 'accent'} style={{ textTransform: 'none', letterSpacing: 0 }}>
              {formatWhen(note.reminderAt)}
            </Text>
          </Pressable>
        ) : null}
        <IconButton icon="Pin" label={t('notes.pin')} tone={note.pinned ? 'primary' : 'ink'} onPress={() => data.updateNote(note.id, { pinned: !note.pinned })} />
        <IconButton icon={speaking ? 'VolumeX' : 'Volume2'} label={t('notes.readAloud')} onPress={readAloud} tone={speaking ? 'primary' : 'ink'} />
        <IconButton icon="Ellipsis" label={t('common.more')} onPress={() => setSheet('more')} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.metaRow}>
          <View style={[styles.dot, { backgroundColor: p.fg }]} />
          <Text variant="caption" tone="muted" style={{ textTransform: 'none', letterSpacing: 0 }}>
            {space_ ? `${space_.name}, ` : ''}
            {t('notes.edited', { when: formatAgo(note.updatedAt) })}
          </Text>
        </View>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder={t(note.kind === 'list' ? 'notes.titleListPlaceholder' : 'notes.titlePlaceholder')}
          placeholderTextColor={colors.inkFaint}
          style={styles.title}
          multiline
          numberOfLines={1}
          blurOnSubmit
          accessibilityLabel={t('notes.titlePlaceholder')}
        />

        {note.kind === 'note' ? (
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder={t('notes.bodyPlaceholder')}
            placeholderTextColor={colors.inkFaint}
            style={styles.body}
            multiline
            textAlignVertical="top"
            scrollEnabled={false}
            accessibilityLabel={t('notes.bodyPlaceholder')}
          />
        ) : (
          <View style={{ marginTop: space.sm }}>
            {open.map((it) => (
              <ItemRow key={it.id} item={it} color={p.fg} />
            ))}
            <View style={styles.addRow}>
              <Icon name="Plus" size={20} color={colors.inkFaint} />
              <TextInput
                ref={addRef}
                value={newItem}
                onChangeText={setNewItem}
                onSubmitEditing={addItem}
                blurOnSubmit={false}
                returnKeyType="next"
                placeholder={t('notes.addItem')}
                placeholderTextColor={colors.inkFaint}
                style={[styles.itemInput, { flex: 1 }]}
              />
            </View>
            {done.length > 0 ? (
              <>
                <Text variant="caption" tone="faint" style={{ marginTop: space.lg, marginBottom: space.xs }}>
                  {t('notes.completed', { count: done.length })}
                </Text>
                {done.map((it) => (
                  <ItemRow key={it.id} item={it} color={p.fg} />
                ))}
              </>
            ) : null}
          </View>
        )}

        {images.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, marginTop: space.xl }}>
            {images.map((a) => (
              <ImageThumb key={a.id} att={a} onRemove={() => data.deleteAttachment(a.id)} />
            ))}
          </ScrollView>
        ) : null}
        {others.length > 0 ? (
          <View style={{ gap: space.sm, marginTop: space.lg }}>
            {others.map((a) =>
              a.kind === 'audio' ? (
                <AudioChip key={a.id} att={a} onRemove={() => data.deleteAttachment(a.id)} />
              ) : (
                <FileChip key={a.id} att={a} onRemove={() => data.deleteAttachment(a.id)} />
              ),
            )}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.toolbar}>
        <ToolbarBtn icon="Bell" label={t('notes.toolbar.reminder')} onPress={() => setSheet('reminder')} active={!!note.reminderAt} />
        <ToolbarBtn icon="Image" label={t('notes.toolbar.photo')} onPress={() => pickImage(false)} />
        <ToolbarBtn icon="Camera" label={t('notes.toolbar.camera')} onPress={() => pickImage(true)} />
        <ToolbarBtn icon="Paperclip" label={t('notes.toolbar.file')} onPress={pickFile} />
        <ToolbarBtn icon="Mic" label={t('notes.toolbar.voice')} onPress={() => router.push({ pathname: '/voice', params: { noteId: note.id } })} />
      </View>

      <ReminderSheet visible={sheet === 'reminder'} current={note.reminderAt} onClose={() => setSheet(null)} onPick={setReminder} />

      <Sheet visible={sheet === 'more'} onClose={() => setSheet(null)}>
        <View style={styles.menu}>
          <Row flat solid icon="Palette" color="rose" title={t('notes.menu.color')} onPress={() => setSheet('color')} />
          <Row flat solid icon={note.locked ? 'LockOpen' : 'Lock'} color="slate" title={note.locked ? t('notes.menu.unlock') : t('notes.menu.lock')} onPress={toggleLock} />
          <Row flat solid icon="History" color="teal" title={t('notes.menu.history')} onPress={openHistory} />
          <Row flat solid icon="Share2" color="blue" title={t('notes.menu.share')} onPress={share} />
          <Row flat solid icon={note.kind === 'note' ? 'ListChecks' : 'StickyNote'} color="green" title={note.kind === 'note' ? t('notes.menu.toList') : t('notes.menu.toNote')} onPress={convert} />
          <Row flat solid icon="Trash2" danger title={t('notes.menu.delete')} onPress={confirmDelete} last />
        </View>
      </Sheet>

      <Sheet visible={sheet === 'color'} onClose={() => setSheet(null)} title={t('notes.menu.color')}>
        <View style={styles.swatches}>
          {palette.map((c) => (
            <Pressable
              key={c.key}
              accessibilityLabel={c.key}
              onPress={() => {
                data.updateNote(note.id, { color: c.key });
                setSheet(null);
              }}
              style={[styles.swatch, { backgroundColor: c.bg, borderColor: note.color === c.key ? c.fg : 'transparent' }]}
            >
              <View style={[styles.swatchDot, { backgroundColor: c.fg }]} />
            </Pressable>
          ))}
        </View>
      </Sheet>

      <Sheet visible={sheet === 'history'} onClose={() => setSheet(null)} title={t('notes.history.title')}>
        <ScrollView style={{ maxHeight: 420 }}>
          {versions.length === 0 ? (
            <Text variant="body" tone="muted" style={{ paddingVertical: space.lg }}>
              {t('notes.history.empty')}
            </Text>
          ) : (
            <View style={styles.menu}>
              {versions.map((v, i) => (
                <Row
                  key={v.id}
                  flat
                  solid
                  icon="Undo2"
                  color="teal"
                  title={v.title || t('notes.untitled')}
                  subtitle={`${formatAgo(v.savedAt)}, ${(v.body || v.items.map((x) => x.text).join(', ')).slice(0, 60)}`}
                  last={i === versions.length - 1}
                  onPress={() =>
                    Alert.alert(t('notes.history.restoreTitle'), t('notes.history.restoreBody'), [
                      { text: t('common.cancel'), style: 'cancel' },
                      {
                        text: t('notes.history.restore'),
                        onPress: async () => {
                          await data.restoreVersion(v);
                          setTitle(v.title);
                          setBody(v.body);
                          setSheet(null);
                        },
                      },
                    ])
                  }
                />
              ))}
            </View>
          )}
        </ScrollView>
      </Sheet>
    </SafeAreaView>
  );
}

function ItemRow({ item, color }: { item: Item; color: string }) {
  const t = useT();
  const update = useData((s) => s.updateItem);
  const remove = useData((s) => s.deleteItem);
  const [text, setText] = useState(item.text);
  useEffect(() => setText(item.text), [item.text]);
  return (
    <View style={styles.itemRow}>
      <Checkbox checked={item.done} color={color} onChange={(v) => update(item.id, { done: v })} />
      <TextInput
        value={text}
        onChangeText={setText}
        onEndEditing={() => (text.trim() ? text !== item.text && update(item.id, { text }) : remove(item.id))}
        style={[styles.itemInput, { flex: 1 }, item.done && styles.itemDone]}
        multiline
        numberOfLines={1}
        blurOnSubmit
        accessibilityLabel={t('notes.itemLabel')}
      />
      <Pressable hitSlop={10} onPress={() => remove(item.id)} accessibilityLabel={t('common.remove')}>
        <Icon name="X" size={16} color={colors.inkFaint} />
      </Pressable>
    </View>
  );
}

function ToolbarBtn({ icon, label, onPress, active }: { icon: string; label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.toolBtn, pressed && { backgroundColor: colors.surfaceAlt }, active && { backgroundColor: colors.primarySoft }]}
    >
      <Icon name={icon} size={21} color={active ? colors.primary : colors.inkMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xl, paddingTop: space.sm, gap: 2 },
  content: { paddingHorizontal: space.xl, paddingBottom: space.xxxl, paddingTop: space.sm },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { ...type.display, color: colors.ink, paddingVertical: 4, paddingHorizontal: 0 },
  body: { ...type.body, fontSize: 16, lineHeight: 25, color: colors.ink, minHeight: 280, marginTop: space.md, paddingHorizontal: 0 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 8 },
  itemInput: { ...type.body, fontSize: 16, color: colors.ink, paddingVertical: 4 },
  itemDone: { color: colors.inkFaint, textDecorationLine: 'line-through' },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 8 },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 6,
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  toolBtn: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  reminderPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.accentSoft, borderRadius: radius.pill, paddingHorizontal: 10, height: 28, marginRight: 4 },
  menu: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' },
  swatches: { flexDirection: 'row', gap: space.md, flexWrap: 'wrap', paddingBottom: space.md },
  swatch: { width: 52, height: 52, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  swatchDot: { width: 18, height: 18, borderRadius: 9 },
});
