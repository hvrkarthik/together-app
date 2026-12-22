import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useT } from '@/cms';
import { NoteCard } from '@/features/cards';
import { useData } from '@/store/data';
import { colors, radius, space, type } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Header } from '@/ui/Header';
import { Icon } from '@/ui/Icon';
import { Card, Chip, EmptyState } from '@/ui/Primitives';
import { Screen } from '@/ui/Screen';
import { Tap } from '@/ui/Tap';

type Filter = 'all' | 'notes' | 'lists' | 'pinned' | 'reminders' | 'locked';
const FILTERS: Filter[] = ['all', 'notes', 'lists', 'pinned', 'reminders', 'locked'];

export default function NotesTab() {
  const t = useT();
  const router = useRouter();
  const notes = useData((s) => s.notes);
  const items = useData((s) => s.items);
  const createNote = useData((s) => s.createNote);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (filter === 'notes' && n.kind !== 'note') return false;
        if (filter === 'lists' && n.kind !== 'list') return false;
        if (filter === 'pinned' && !n.pinned) return false;
        if (filter === 'reminders' && !n.reminderAt) return false;
        if (filter === 'locked' && !n.locked) return false;
        if (!q) return true;
        if (n.locked) return n.title.toLowerCase().includes(q); // never search inside locked content
        const inItems = items.some((i) => i.noteId === n.id && i.text.toLowerCase().includes(q));
        return n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q) || inItems;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, items, filter, query]);

  async function add(kind: 'note' | 'list') {
    const id = await createNote({ kind, color: kind === 'list' ? 'green' : 'blue' });
    router.push(`/note/${id}`);
  }

  return (
    <Screen>
      <Header large title={t('notes.title')} backLabel={t('common.back')} />

      <View style={styles.search}>
        <Icon name="Search" size={18} color={colors.inkFaint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('notes.search')}
          placeholderTextColor={colors.inkFaint}
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel={t('notes.search')}
        />
        {query ? <Tap hitSlop={10} onPress={() => setQuery('')} accessibilityLabel={t('common.close')}><Icon name="X" size={18} color={colors.ink} /></Tap> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} style={{ flexGrow: 0, marginHorizontal: -space.xl }}>
        <View style={{ width: space.xl - space.sm }} />
        {FILTERS.map((f) => (
          <Chip key={f} label={t(`notes.filters.${f}`)} selected={filter === f} onPress={() => setFilter(f)} />
        ))}
        <View style={{ width: space.xl - space.sm }} />
      </ScrollView>

      {visible.length > 0 ? (
        <Card style={styles.list}>
          {visible.map((n, i) => (
            <NoteCard key={n.id} note={n} onPress={() => router.push(`/note/${n.id}`)} last={i === visible.length - 1} />
          ))}
        </Card>
      ) : null}

      {visible.length === 0 ? (
        <EmptyState
          icon={query ? 'SearchX' : 'NotebookPen'}
          title={query ? t('notes.noResults.title') : t('notes.empty.title')}
          body={query ? t('notes.noResults.body') : t('notes.empty.body')}
          action={
            !query ? (
              <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
                <Button label={t('notes.empty.newNote')} icon="Plus" onPress={() => add('note')} />
                <Button label={t('notes.empty.newList')} variant="secondary" icon="ListChecks" onPress={() => add('list')} />
              </View>
            ) : undefined
          }
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    marginBottom: space.md,
  },
  list: { marginTop: space.sm, padding: 0, paddingHorizontal: space.lg },
  searchInput: { flex: 1, ...type.body, fontSize: 16, color: colors.ink, height: 52 },
  filters: { gap: space.sm, paddingVertical: 2 },
});
