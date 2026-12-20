import { create } from 'zustand';

interface UiState {
  createOpen: boolean;
  setCreateOpen: (v: boolean) => void;
}

export const useUi = create<UiState>((set) => ({
  createOpen: false,
  setCreateOpen: (createOpen) => set({ createOpen }),
}));
