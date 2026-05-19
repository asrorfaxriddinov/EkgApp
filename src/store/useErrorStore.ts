import { create } from 'zustand';

interface ErrorStore {
  errors: string[];          // barcha errorlar ro'yxati
  addError: (msg: string) => void;
  clearErrors: () => void;
}

export const useErrorStore = create<ErrorStore>((set) => ({
  errors: [],

  addError: (msg) =>
    set((state) => {
      // Bir xil error ikki marta qo'shilmasin
      if (state.errors.includes(msg)) return state;
      return { errors: [...state.errors, msg] };
    }),

  clearErrors: () => set({ errors: [] }),
}));