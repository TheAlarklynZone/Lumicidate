import { create } from "zustand";
import type {
  AppSettings,
  AppState,
  CalendarConfig,
  Routine,
  RoutineCompletion,
  UpdateChannel,
} from "../../shared/types";

interface AppStore {
  state: AppState | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
  setCalendar: (config: CalendarConfig) => Promise<void>;
  saveRoutine: (routine: Routine) => Promise<void>;
  deleteRoutine: (routineId: string) => Promise<void>;
  recordCompletion: (completion: RoutineCompletion) => Promise<void>;
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>;
  setUpdateChannel: (channel: UpdateChannel) => Promise<void>;
}

export const useAppStore = create<AppStore>((set) => ({
  state: null,
  isLoading: true,

  refresh: async () => {
    const state = await window.lumicidate.getState();
    set({ state, isLoading: false });
  },

  setCalendar: async (config) => {
    const state = await window.lumicidate.setCalendar(config);
    set({ state });
  },

  saveRoutine: async (routine) => {
    const state = await window.lumicidate.saveRoutine(routine);
    set({ state });
  },

  deleteRoutine: async (routineId) => {
    const state = await window.lumicidate.deleteRoutine(routineId);
    set({ state });
  },

  recordCompletion: async (completion) => {
    const state = await window.lumicidate.recordCompletion(completion);
    set({ state });
  },

  updateSettings: async (settings) => {
    const state = await window.lumicidate.updateSettings(settings);
    set({ state });
  },

  setUpdateChannel: async (channel) => {
    const state = await window.lumicidate.setUpdateChannel(channel);
    set({ state });
  },
}));
