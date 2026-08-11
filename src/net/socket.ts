import PartySocket from "partysocket";
import { ClientMessage, ServerMessage } from "../shared/types";
import { HEARTBEAT_MS } from "../shared/config";
import { useAppStore } from "../state/store";

let socket: PartySocket | null = null;
let heartbeatTimer: any = null;
const messageHandlers = new Set<(msg: ServerMessage) => void>();

export function connectSocket(name: string = "Guest", avatarId: number = 1) {
  if (socket) {
    socket.close();
  }

  const env = (import.meta as any).env;
  const host = env?.VITE_PARTYKIT_HOST || "localhost:1999";
  useAppStore.getState().setConnectionStatus("connecting");

  socket = new PartySocket({
    host,
    room: "office",
  });

  socket.addEventListener("open", () => {
    useAppStore.getState().setConnectionStatus("connected");
    sendSocketMessage({ t: "join", name, avatarId });

    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(() => {
      sendSocketMessage({ t: "ping" });
    }, HEARTBEAT_MS);
  });

  socket.addEventListener("message", (event) => {
    try {
      const msg: ServerMessage = JSON.parse(event.data);
      messageHandlers.forEach((handler) => handler(msg));
    } catch (e) {
      console.error("Failed to parse server message:", e);
    }
  });

  socket.addEventListener("close", () => {
    useAppStore.getState().setConnectionStatus("disconnected");
    if (heartbeatTimer) clearInterval(heartbeatTimer);
  });

  socket.addEventListener("error", () => {
    useAppStore.getState().setConnectionStatus("reconnecting");
  });
}

export function sendSocketMessage(msg: ClientMessage) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(msg));
  }
}

export function onSocketMessage(handler: (msg: ServerMessage) => void) {
  messageHandlers.add(handler);
  return () => {
    messageHandlers.delete(handler);
  };
}

export function disconnectSocket() {
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  if (socket) {
    socket.close();
    socket = null;
  }
}
