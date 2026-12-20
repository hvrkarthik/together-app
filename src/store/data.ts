import { create } from 'zustand';

import { getDb } from '@/db/database';
import { newId } from '@/lib/id';
import type {
  Attachment,
  AttachmentKind,
  Expense,
  Item,
  Member,
  Note,
  NoteKind,
  Settlement,
  Space,
  SpaceBundle,
  Version,
} from './types';

/* ---------- row <-> model mapping ---------- */

type Row = Record<string, any>;
const b = (v: unknown) => v === 1 || v === true;

const toSpace = (r: Row): Space => ({
  id: r.id, name: r.name, kind: r.kind, color: r.color, icon: r.icon,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const toMember = (r: Row): Member => ({
  id: r.id, spaceId: r.space_id, name: r.name, isMe: b(r.is_me), updatedAt: r.updated_at,
});
const toNote = (r: Row): Note => ({
  id: r.id, spaceId: r.space_id, kind: r.kind, title: r.title, body: r.body, color: r.color,
  pinned: b(r.pinned), locked: b(r.locked), reminderAt: r.reminder_at, reminderNotifId: r.reminder_notif_id,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const toItem = (r: Row): Item => ({
  id: r.id, noteId: r.note_id, text: r.text, done: b(r.done), position: r.position, updatedAt: r.updated_at,
});
const toAttachment = (r: Row): Attachment => ({
  id: r.id, noteId: r.note_id, kind: r.kind, uri: r.uri, name: r.name, createdAt: r.created_at,
});
const toExpense = (r: Row): Expense => ({
  id: r.id, spaceId: r.space_id, title: r.title, amount: r.amount, category: r.category, paidBy: r.paid_by,
  split: r.split_json ? JSON.parse(r.split_json) : null, spentAt: r.spent_at, updatedAt: r.updated_at,
});
const toSettlement = (r: Row): Settlement => ({
  id: r.id, spaceId: r.space_id, from: r.from_member, to: r.to_member, amount: r.amount,
  settledAt: r.settled_at, updatedAt: r.updated_at,
});

/* ---------- store ---------- */

interface DataState {
  ready: boolean;
  spaces: Space[];
  members: Member[];
  notes: Note[];
  items: Item[];
  attachments: Attachment[];
  expenses: Expense[];
  settlements: Settlement[];

  load: () => Promise<void>;

  createSpace: (input: { name: string; kind: string; color: string; icon: string; myName: string; others?: string[] }) => Promise<string>;
  updateSpace: (id: string, patch: Partial<Pick<Space, 'name' | 'color' | 'icon' | 'kind'>>) => Promise<void>;
  deleteSpace: (id: string) => Promise<void>;
  addMember: (spaceId: string, name: string) => Promise<string>;
  removeMember: (id: string) => Promise<void>;
  claimMember: (spaceId: string, memberId: string) => Promise<void>;

  createNote: (input: { kind: NoteKind; spaceId?: string | null; title?: string; body?: string; color?: string; items?: string[] }) => Promise<string>;
  updateNote: (id: string, patch: Partial<Omit<Note, 'id' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;

  addItem: (noteId: string, text: string) => Promise<string>;
  updateItem: (id: string, patch: Partial<Pick<Item, 'text' | 'done'>>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  replaceItems: (noteId: string, items: { text: string; done: boolean }[]) => Promise<void>;

  addAttachment: (noteId: string, kind: AttachmentKind, uri: string, name: string) => Promise<void>;
  deleteAttachment: (id: string) => Promise<void>;

  saveVersion: (noteId: string) => Promise<void>;
  listVersions: (noteId: string) => Promise<Version[]>;
  restoreVersion: (v: Version) => Promise<void>;

  addExpense: (input: Omit<Expense, 'id' | 'updatedAt'>) => Promise<string>;
  updateExpense: (id: string, patch: Partial<Omit<Expense, 'id' | 'updatedAt'>>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addSettlement: (input: { spaceId: string; from: string; to: string; amount: number }) => Promise<void>;

  buildBundle: (spaceId: string) => SpaceBundle | null;
  importBundle: (bundle: SpaceBundle) => Promise<{ spaceId: string; isNew: boolean }>;
}

const now = () => Date.now();
const MAX_VERSIONS = 30;

export const useData = create<DataState>((set, get) => ({
  ready: false,
  spaces: [], members: [], notes: [], items: [], attachments: [], expenses: [], settlements: [],

  async load() {
    const db = await getDb();
    const [spaces, members, notes, items, attachments, expenses, settlements] = await Promise.all([
      db.getAllAsync<Row>('SELECT * FROM spaces WHERE deleted = 0 ORDER BY updated_at DESC'),
      db.getAllAsync<Row>('SELECT * FROM members WHERE deleted = 0'),
      db.getAllAsync<Row>('SELECT * FROM notes WHERE deleted = 0 ORDER BY updated_at DESC'),
      db.getAllAsync<Row>('SELECT * FROM items WHERE deleted = 0 ORDER BY position ASC'),
      db.getAllAsync<Row>('SELECT * FROM attachments ORDER BY created_at ASC'),
      db.getAllAsync<Row>('SELECT * FROM expenses WHERE deleted = 0 ORDER BY spent_at DESC'),
      db.getAllAsync<Row>('SELECT * FROM settlements WHERE deleted = 0 ORDER BY settled_at DESC'),
    ]);
    set({
      ready: true,
      spaces: spaces.map(toSpace), members: members.map(toMember), notes: notes.map(toNote),
      items: items.map(toItem), attachments: attachments.map(toAttachment),
      expenses: expenses.map(toExpense), settlements: settlements.map(toSettlement),
    });
  },

  /* ----- spaces & members ----- */
  async createSpace({ name, kind, color, icon, myName, others = [] }) {
    const db = await getDb();
    const t = now();
    const space: Space = { id: newId(), name, kind, color, icon, createdAt: t, updatedAt: t };
    await db.runAsync(
      'INSERT INTO spaces (id,name,kind,color,icon,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',
      space.id, name, kind, color, icon, t, t,
    );
    const members: Member[] = [
      { id: newId(), spaceId: space.id, name: myName, isMe: true, updatedAt: t },
      ...others.filter(Boolean).map((n) => ({ id: newId(), spaceId: space.id, name: n, isMe: false, updatedAt: t })),
    ];
    for (const m of members) {
      await db.runAsync('INSERT INTO members (id,space_id,name,is_me,updated_at) VALUES (?,?,?,?,?)', m.id, m.spaceId, m.name, m.isMe ? 1 : 0, t);
    }
    set((s) => ({ spaces: [space, ...s.spaces], members: [...s.members, ...members] }));
    return space.id;
  },

  async updateSpace(id, patch) {
    const db = await getDb();
    const t = now();
    const cur = get().spaces.find((x) => x.id === id);
    if (!cur) return;
    const next = { ...cur, ...patch, updatedAt: t };
    await db.runAsync('UPDATE spaces SET name=?, kind=?, color=?, icon=?, updated_at=? WHERE id=?', next.name, next.kind, next.color, next.icon, t, id);
    set((s) => ({ spaces: s.spaces.map((x) => (x.id === id ? next : x)) }));
  },

  async deleteSpace(id) {
    const db = await getDb();
    const t = now();
    await db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE spaces SET deleted=1, updated_at=? WHERE id=?', t, id);
      await db.runAsync('UPDATE notes SET deleted=1, updated_at=? WHERE space_id=?', t, id);
      await db.runAsync('UPDATE expenses SET deleted=1, updated_at=? WHERE space_id=?', t, id);
      await db.runAsync('UPDATE members SET deleted=1, updated_at=? WHERE space_id=?', t, id);
      await db.runAsync('UPDATE settlements SET deleted=1, updated_at=? WHERE space_id=?', t, id);
    });
    set((s) => ({
      spaces: s.spaces.filter((x) => x.id !== id),
      notes: s.notes.filter((x) => x.spaceId !== id),
      expenses: s.expenses.filter((x) => x.spaceId !== id),
      members: s.members.filter((x) => x.spaceId !== id),
      settlements: s.settlements.filter((x) => x.spaceId !== id),
    }));
  },

  async addMember(spaceId, name) {
    const db = await getDb();
    const t = now();
    const m: Member = { id: newId(), spaceId, name, isMe: false, updatedAt: t };
    await db.runAsync('INSERT INTO members (id,space_id,name,is_me,updated_at) VALUES (?,?,?,0,?)', m.id, spaceId, name, t);
    set((s) => ({ members: [...s.members, m] }));
    return m.id;
  },

  async removeMember(id) {
    const db = await getDb();
    await db.runAsync('UPDATE members SET deleted=1, updated_at=? WHERE id=?', now(), id);
    set((s) => ({ members: s.members.filter((m) => m.id !== id) }));
  },

  async claimMember(spaceId, memberId) {
    const db = await getDb();
    await db.runAsync('UPDATE members SET is_me = (id = ?) WHERE space_id = ?', memberId, spaceId);
    set((s) => ({ members: s.members.map((m) => (m.spaceId === spaceId ? { ...m, isMe: m.id === memberId } : m)) }));
  },

  /* ----- notes & lists ----- */
  async createNote({ kind, spaceId = null, title = '', body = '', color = 'blue', items = [] }) {
    const db = await getDb();
    const t = now();
    const note: Note = {
      id: newId(), spaceId, kind, title, body, color, pinned: false, locked: false,
      reminderAt: null, reminderNotifId: null, createdAt: t, updatedAt: t,
    };
    await db.runAsync(
      'INSERT INTO notes (id,space_id,kind,title,body,color,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)',
      note.id, spaceId, kind, title, body, color, t, t,
    );
    const newItems: Item[] = items.map((text, i) => ({ id: newId(), noteId: note.id, text, done: false, position: i, updatedAt: t }));
    for (const it of newItems) {
      await db.runAsync('INSERT INTO items (id,note_id,text,done,position,updated_at) VALUES (?,?,?,0,?,?)', it.id, it.noteId, it.text, it.position, t);
    }
    set((s) => ({ notes: [note, ...s.notes], items: [...s.items, ...newItems] }));
    return note.id;
  },

  async updateNote(id, patch) {
    const db = await getDb();
    const cur = get().notes.find((n) => n.id === id);
    if (!cur) return;
    const t = now();
    const next: Note = { ...cur, ...patch, updatedAt: t };
    await db.runAsync(
      `UPDATE notes SET space_id=?, kind=?, title=?, body=?, color=?, pinned=?, locked=?, reminder_at=?, reminder_notif_id=?, updated_at=? WHERE id=?`,
      next.spaceId, next.kind, next.title, next.body, next.color, next.pinned ? 1 : 0, next.locked ? 1 : 0,
      next.reminderAt, next.reminderNotifId, t, id,
    );
    set((s) => ({ notes: [next, ...s.notes.filter((n) => n.id !== id)] }));
  },

  async deleteNote(id) {
    const db = await getDb();
    const t = now();
    await db.runAsync('UPDATE notes SET deleted=1, updated_at=? WHERE id=?', t, id);
    await db.runAsync('UPDATE items SET deleted=1, updated_at=? WHERE note_id=?', t, id);
    set((s) => ({ notes: s.notes.filter((n) => n.id !== id), items: s.items.filter((i) => i.noteId !== id) }));
  },

  /* ----- checklist items ----- */
  async addItem(noteId, text) {
    const db = await getDb();
    const t = now();
    const position = get().items.filter((i) => i.noteId === noteId).reduce((m, i) => Math.max(m, i.position + 1), 0);
    const item: Item = { id: newId(), noteId, text, done: false, position, updatedAt: t };
    await db.runAsync('INSERT INTO items (id,note_id,text,done,position,updated_at) VALUES (?,?,?,0,?,?)', item.id, noteId, text, position, t);
    await touchNote(noteId, set, get);
    set((s) => ({ items: [...s.items, item] }));
    return item.id;
  },

  async updateItem(id, patch) {
    const db = await getDb();
    const cur = get().items.find((i) => i.id === id);
    if (!cur) return;
    const t = now();
    const next = { ...cur, ...patch, updatedAt: t };
    await db.runAsync('UPDATE items SET text=?, done=?, updated_at=? WHERE id=?', next.text, next.done ? 1 : 0, t, id);
    await touchNote(cur.noteId, set, get);
    set((s) => ({ items: s.items.map((i) => (i.id === id ? next : i)) }));
  },

  async deleteItem(id) {
    const db = await getDb();
    const cur = get().items.find((i) => i.id === id);
    await db.runAsync('UPDATE items SET deleted=1, updated_at=? WHERE id=?', now(), id);
    if (cur) await touchNote(cur.noteId, set, get);
    set((s) => ({ items: s.items.filter((i) => i.id !== id) }));
  },

  async replaceItems(noteId, list) {
    const db = await getDb();
    const t = now();
    await db.runAsync('UPDATE items SET deleted=1, updated_at=? WHERE note_id=?', t, noteId);
    const fresh: Item[] = list.map((it, i) => ({ id: newId(), noteId, text: it.text, done: it.done, position: i, updatedAt: t }));
    for (const it of fresh) {
      await db.runAsync('INSERT INTO items (id,note_id,text,done,position,updated_at) VALUES (?,?,?,?,?,?)', it.id, noteId, it.text, it.done ? 1 : 0, it.position, t);
    }
    await touchNote(noteId, set, get);
    set((s) => ({ items: [...s.items.filter((i) => i.noteId !== noteId), ...fresh] }));
  },

  /* ----- attachments ----- */
  async addAttachment(noteId, kind, uri, name) {
    const db = await getDb();
    const a: Attachment = { id: newId(), noteId, kind, uri, name, createdAt: now() };
    await db.runAsync('INSERT INTO attachments (id,note_id,kind,uri,name,created_at) VALUES (?,?,?,?,?,?)', a.id, noteId, kind, uri, name, a.createdAt);
    await touchNote(noteId, set, get);
    set((s) => ({ attachments: [...s.attachments, a] }));
  },

  async deleteAttachment(id) {
    const db = await getDb();
    await db.runAsync('DELETE FROM attachments WHERE id=?', id);
    set((s) => ({ attachments: s.attachments.filter((a) => a.id !== id) }));
  },

  /* ----- version history ----- */
  async saveVersion(noteId) {
    const db = await getDb();
    const note = get().notes.find((n) => n.id === noteId);
    if (!note) return;
    const items = get().items.filter((i) => i.noteId === noteId).map(({ id, text, done, position }) => ({ id, text, done, position }));
    const last = await db.getFirstAsync<Row>('SELECT * FROM versions WHERE note_id=? ORDER BY saved_at DESC LIMIT 1', noteId);
    const itemsJson = JSON.stringify(items);
    if (last && last.title === note.title && last.body === note.body && last.items_json === itemsJson) return;
    if (!note.title && !note.body && items.length === 0) return;
    await db.runAsync('INSERT INTO versions (id,note_id,title,body,items_json,saved_at) VALUES (?,?,?,?,?,?)', newId(), noteId, note.title, note.body, itemsJson, now());
    await db.runAsync(
      `DELETE FROM versions WHERE note_id=? AND id NOT IN (SELECT id FROM versions WHERE note_id=? ORDER BY saved_at DESC LIMIT ${MAX_VERSIONS})`,
      noteId, noteId,
    );
  },

  async listVersions(noteId) {
    const db = await getDb();
    const rows = await db.getAllAsync<Row>('SELECT * FROM versions WHERE note_id=? ORDER BY saved_at DESC', noteId);
    return rows.map((r) => ({ id: r.id, noteId: r.note_id, title: r.title, body: r.body, items: JSON.parse(r.items_json), savedAt: r.saved_at }));
  },

  async restoreVersion(v) {
    await get().saveVersion(v.noteId); // keep what we are replacing
    await get().updateNote(v.noteId, { title: v.title, body: v.body });
    await get().replaceItems(v.noteId, v.items.map((i) => ({ text: i.text, done: i.done })));
  },

  /* ----- expenses ----- */
  async addExpense(input) {
    const db = await getDb();
    const t = now();
    const e: Expense = { ...input, id: newId(), updatedAt: t };
    await db.runAsync(
      'INSERT INTO expenses (id,space_id,title,amount,category,paid_by,split_json,spent_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)',
      e.id, e.spaceId, e.title, e.amount, e.category, e.paidBy, e.split ? JSON.stringify(e.split) : null, e.spentAt, t,
    );
    set((s) => ({ expenses: [e, ...s.expenses].sort((a, b) => b.spentAt - a.spentAt) }));
    return e.id;
  },

  async updateExpense(id, patch) {
    const db = await getDb();
    const cur = get().expenses.find((e) => e.id === id);
    if (!cur) return;
    const t = now();
    const next: Expense = { ...cur, ...patch, updatedAt: t };
    await db.runAsync(
      'UPDATE expenses SET space_id=?, title=?, amount=?, category=?, paid_by=?, split_json=?, spent_at=?, updated_at=? WHERE id=?',
      next.spaceId, next.title, next.amount, next.category, next.paidBy, next.split ? JSON.stringify(next.split) : null, next.spentAt, t, id,
    );
    set((s) => ({ expenses: s.expenses.map((e) => (e.id === id ? next : e)).sort((a, b) => b.spentAt - a.spentAt) }));
  },

  async deleteExpense(id) {
    const db = await getDb();
    await db.runAsync('UPDATE expenses SET deleted=1, updated_at=? WHERE id=?', now(), id);
    set((s) => ({ expenses: s.expenses.filter((e) => e.id !== id) }));
  },

  async addSettlement({ spaceId, from, to, amount }) {
    const db = await getDb();
    const t = now();
    const st: Settlement = { id: newId(), spaceId, from, to, amount, settledAt: t, updatedAt: t };
    await db.runAsync('INSERT INTO settlements (id,space_id,from_member,to_member,amount,settled_at,updated_at) VALUES (?,?,?,?,?,?,?)', st.id, spaceId, from, to, amount, t, t);
    set((s) => ({ settlements: [st, ...s.settlements] }));
  },

  /* ----- sharing ----- */
  buildBundle(spaceId) {
    const s = get();
    const space = s.spaces.find((x) => x.id === spaceId);
    if (!space) return null;
    const notes = s.notes.filter((n) => n.spaceId === spaceId && !n.locked);
    const ids = new Set(notes.map((n) => n.id));
    return {
      v: 1,
      space,
      members: s.members.filter((m) => m.spaceId === spaceId),
      notes,
      items: s.items.filter((i) => ids.has(i.noteId)),
      expenses: s.expenses.filter((e) => e.spaceId === spaceId),
      settlements: s.settlements.filter((x) => x.spaceId === spaceId),
    };
  },

  /** Last-write-wins merge by record id and updatedAt. */
  async importBundle(bundle) {
    const db = await getDb();
    const existing = get().spaces.find((x) => x.id === bundle.space.id);
    const isNew = !existing;
    await db.withTransactionAsync(async () => {
      const newer = async (table: string, id: string, updatedAt: number) => {
        const row = await db.getFirstAsync<{ updated_at: number }>(`SELECT updated_at FROM ${table} WHERE id=?`, id);
        return !row || updatedAt > row.updated_at;
      };
      const sp = bundle.space;
      if (await newer('spaces', sp.id, sp.updatedAt)) {
        await db.runAsync(
          'INSERT OR REPLACE INTO spaces (id,name,kind,color,icon,created_at,updated_at,deleted) VALUES (?,?,?,?,?,?,?,0)',
          sp.id, sp.name, sp.kind, sp.color, sp.icon, sp.createdAt, sp.updatedAt,
        );
      }
      for (const m of bundle.members) {
        if (await newer('members', m.id, m.updatedAt)) {
          const local = get().members.find((x) => x.id === m.id);
          await db.runAsync('INSERT OR REPLACE INTO members (id,space_id,name,is_me,updated_at,deleted) VALUES (?,?,?,?,?,0)', m.id, m.spaceId, m.name, local?.isMe ? 1 : 0, m.updatedAt);
        }
      }
      for (const n of bundle.notes) {
        if (await newer('notes', n.id, n.updatedAt)) {
          const local = get().notes.find((x) => x.id === n.id);
          await db.runAsync(
            'INSERT OR REPLACE INTO notes (id,space_id,kind,title,body,color,pinned,locked,reminder_at,reminder_notif_id,created_at,updated_at,deleted) VALUES (?,?,?,?,?,?,?,0,?,?,?,?,0)',
            n.id, n.spaceId, n.kind, n.title, n.body, n.color, n.pinned ? 1 : 0, local?.reminderAt ?? null, local?.reminderNotifId ?? null, n.createdAt, n.updatedAt,
          );
        }
      }
      for (const i of bundle.items) {
        if (await newer('items', i.id, i.updatedAt)) {
          await db.runAsync('INSERT OR REPLACE INTO items (id,note_id,text,done,position,updated_at,deleted) VALUES (?,?,?,?,?,?,0)', i.id, i.noteId, i.text, i.done ? 1 : 0, i.position, i.updatedAt);
        }
      }
      for (const e of bundle.expenses) {
        if (await newer('expenses', e.id, e.updatedAt)) {
          await db.runAsync(
            'INSERT OR REPLACE INTO expenses (id,space_id,title,amount,category,paid_by,split_json,spent_at,updated_at,deleted) VALUES (?,?,?,?,?,?,?,?,?,0)',
            e.id, e.spaceId, e.title, e.amount, e.category, e.paidBy, e.split ? JSON.stringify(e.split) : null, e.spentAt, e.updatedAt,
          );
        }
      }
      for (const x of bundle.settlements) {
        if (await newer('settlements', x.id, x.updatedAt)) {
          await db.runAsync('INSERT OR REPLACE INTO settlements (id,space_id,from_member,to_member,amount,settled_at,updated_at,deleted) VALUES (?,?,?,?,?,?,?,0)', x.id, x.spaceId, x.from, x.to, x.amount, x.settledAt, x.updatedAt);
        }
      }
    });
    await get().load();
    return { spaceId: bundle.space.id, isNew };
  },
}));

async function touchNote(noteId: string, set: (fn: (s: DataState) => Partial<DataState>) => void, get: () => DataState) {
  const db = await getDb();
  const t = now();
  await db.runAsync('UPDATE notes SET updated_at=? WHERE id=?', t, noteId);
  set((s) => ({ notes: s.notes.map((n) => (n.id === noteId ? { ...n, updatedAt: t } : n)) }));
  void get;
}
