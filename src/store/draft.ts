import { create } from 'zustand';

/** Hand-off between the scanner and the expense form (avoids stacking duplicate forms). */
interface DraftState {
  expense: { amount?: string; title?: string } | null;
  setExpense: (d: DraftState['expense']) => void;
}

export const useDraft = create<DraftState>((set) => ({
  expense: null,
  setExpense: (expense) => set({ expense }),
}));
