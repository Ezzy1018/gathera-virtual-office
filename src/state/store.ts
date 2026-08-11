import { create } from "zustand";

export interface UiPlayer {
  id: string;
  name: string;
  avatarId: number;
  distanceTiles: number;
  muted: boolean;
  cam: boolean;
  ghost: boolean;
  handRaised?: boolean;
  isHost?: boolean;
}

export interface AppState {
  myId: string | null;
  connectionStatus: "disconnected" | "connecting" | "connected" | "reconnecting";
  players: UiPlayer[];
  currentZone: string | null;
  activeSidebar: "chat" | "participants" | null;
  unreadChatCount: number;
  isMuted: boolean;
  isCamOn: boolean;
  isHandRaised: boolean;
  isGhost: boolean;
  toastMessage: string | null;

  setMyId: (id: string | null) => void;
  setConnectionStatus: (status: AppState["connectionStatus"]) => void;
  setPlayers: (players: UiPlayer[]) => void;
  setCurrentZone: (zone: string | null) => void;
  setActiveSidebar: (sidebar: "chat" | "participants" | null) => void;
  toggleSidebar: (sidebar: "chat" | "participants") => void;
  incrementUnreadChat: () => void;
  clearUnreadChat: () => void;
  setIsMuted: (muted: boolean) => void;
  setIsCamOn: (cam: boolean) => void;
  setIsHandRaised: (raised: boolean) => void;
  setIsGhost: (ghost: boolean) => void;
  showToast: (msg: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  myId: null,
  connectionStatus: "disconnected",
  players: [],
  currentZone: null,
  activeSidebar: null,
  unreadChatCount: 0,
  isMuted: true,
  isCamOn: false,
  isHandRaised: false,
  isGhost: false,
  toastMessage: null,

  setMyId: (id) => set({ myId: id }),
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  setPlayers: (players) => set({ players }),
  setCurrentZone: (zone) => set({ currentZone: zone }),
  setActiveSidebar: (sidebar) => set({ activeSidebar: sidebar }),
  toggleSidebar: (sidebar) => {
    const current = get().activeSidebar;
    const next = current === sidebar ? null : sidebar;
    if (next === "chat") {
      set({ activeSidebar: next, unreadChatCount: 0 });
    } else {
      set({ activeSidebar: next });
    }
  },
  incrementUnreadChat: () => {
    if (get().activeSidebar !== "chat") {
      set((state) => ({ unreadChatCount: state.unreadChatCount + 1 }));
    }
  },
  clearUnreadChat: () => set({ unreadChatCount: 0 }),
  setIsMuted: (muted) => set({ isMuted: muted }),
  setIsCamOn: (cam) => set({ isCamOn: cam }),
  setIsHandRaised: (raised) => set({ isHandRaised: raised }),
  setIsGhost: (ghost) => set({ isGhost: ghost }),
  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) {
        set({ toastMessage: null });
      }
    }, 3000);
  },
}));
