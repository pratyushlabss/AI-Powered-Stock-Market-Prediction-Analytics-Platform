import { create } from "zustand";

interface Notification {
  id:      string;
  ticker:  string;
  message: string;
  ts:      string;
}

interface AlertState {
  notifications: Notification[];
  wsConnected:   boolean;

  addNotification:    (n: Notification) => void;
  clearNotifications: ()                => void;
  setWsConnected:     (v: boolean)      => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  notifications: [],
  wsConnected:   false,

  addNotification: (n) =>
    set((s) => ({ notifications: [n, ...s.notifications].slice(0, 50) })),
  clearNotifications: () => set({ notifications: [] }),
  setWsConnected:     (v) => set({ wsConnected: v }),
}));
