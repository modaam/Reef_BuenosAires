/** The Ask AI conversation and its side panel (UI state only). */
import { create } from 'zustand';
import { useUi } from '../../app/uiStore';
import { buildAskContext } from './context';
import { ask, type Answer } from './provider';

export interface AskTurn {
  id: number;
  question: string;
  /** Null while the answer is on its way. */
  answer: Answer | null;
  failed?: boolean;
}

interface AskState {
  open: boolean;
  /** Robot the conversation is about (opened from a robot page), or null for the whole plant. */
  focusRobotId: string | null;
  turns: AskTurn[];
  openPanel(focusRobotId?: string | null): void;
  close(): void;
  clear(): void;
  /** Ask a question: opens the panel, shows the question, then the answer. */
  submit(question: string, focusRobotId?: string | null): Promise<void>;
}

let nextId = 1;

export const useAsk = create<AskState>((set, get) => ({
  open: false,
  focusRobotId: null,
  turns: [],
  openPanel: (focusRobotId = null) => {
    // One side panel at a time.
    if (useUi.getState().scenariosOpen) useUi.getState().setScenariosOpen(false);
    set((s) => ({ open: true, focusRobotId, turns: s.focusRobotId === focusRobotId ? s.turns : [] }));
  },
  close: () => set({ open: false }),
  clear: () => set({ turns: [] }),
  submit: async (question, focusRobotId) => {
    const q = question.trim();
    if (!q) return;
    if (focusRobotId !== undefined || !get().open) get().openPanel(focusRobotId ?? null);
    const id = nextId++;
    set((s) => ({ turns: [...s.turns, { id, question: q, answer: null }] }));
    try {
      const answer = await ask(q, buildAskContext(get().focusRobotId));
      set((s) => ({ turns: s.turns.map((t) => (t.id === id ? { ...t, answer } : t)) }));
    } catch {
      set((s) => ({ turns: s.turns.map((t) => (t.id === id ? { ...t, failed: true } : t)) }));
    }
  },
}));
