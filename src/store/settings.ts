import { create } from 'zustand';

import { kvGet, kvSet } from '@/db/kv';
import type { CurrencyCode } from '@/lib/money';

interface SettingsState {
  ready: boolean;
  onboarded: boolean;
  myName: string;
  currency: CurrencyCode;
  appLock: boolean;
  shakeToUndo: boolean;
  load: () => Promise<void>;
  set: <K extends keyof Omit<SettingsState, 'ready' | 'load' | 'set'>>(key: K, value: SettingsState[K]) => Promise<void>;
}

const KEYS = ['onboarded', 'myName', 'currency', 'appLock', 'shakeToUndo'] as const;

export const useSettings = create<SettingsState>((set) => ({
  ready: false,
  onboarded: false,
  myName: '',
  currency: 'INR',
  appLock: false,
  shakeToUndo: true,

  async load() {
    const patch: Record<string, unknown> = {};
    for (const k of KEYS) {
      const raw = await kvGet(`setting.${k}`);
      if (raw !== null) patch[k] = JSON.parse(raw);
    }
    set({ ...patch, ready: true });
  },

  async set(key, value) {
    set({ [key]: value } as Partial<SettingsState>);
    await kvSet(`setting.${key}`, JSON.stringify(value));
  },
}));
