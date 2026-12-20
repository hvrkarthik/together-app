import type { Split } from '@/lib/splits';

export type NoteKind = 'note' | 'list';

export interface Space {
  id: string;
  name: string;
  kind: string; // family | trip | friends | home | study | couple | personal | custom
  color: string;
  icon: string;
  createdAt: number;
  updatedAt: number;
}

export interface Member {
  id: string;
  spaceId: string;
  name: string;
  isMe: boolean;
  updatedAt: number;
}

export interface Note {
  id: string;
  spaceId: string | null;
  kind: NoteKind;
  title: string;
  body: string;
  color: string;
  pinned: boolean;
  locked: boolean;
  reminderAt: number | null;
  reminderNotifId: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface Item {
  id: string;
  noteId: string;
  text: string;
  done: boolean;
  position: number;
  updatedAt: number;
}

export interface Version {
  id: string;
  noteId: string;
  title: string;
  body: string;
  items: { id: string; text: string; done: boolean; position: number }[];
  savedAt: number;
}

export type AttachmentKind = 'image' | 'file' | 'audio';

export interface Attachment {
  id: string;
  noteId: string;
  kind: AttachmentKind;
  uri: string;
  name: string;
  createdAt: number;
}

export interface Expense {
  id: string;
  spaceId: string | null;
  title: string;
  amount: number; // minor units
  category: string;
  paidBy: string | null;
  split: Split | null;
  spentAt: number;
  updatedAt: number;
}

export interface Settlement {
  id: string;
  spaceId: string;
  from: string;
  to: string;
  amount: number;
  settledAt: number;
  updatedAt: number;
}

/** Portable snapshot of a space - exchanged via QR / file between devices. */
export interface SpaceBundle {
  v: 1;
  space: Space;
  members: Member[];
  notes: Note[];
  items: Item[];
  expenses: Expense[];
  settlements: Settlement[];
}
