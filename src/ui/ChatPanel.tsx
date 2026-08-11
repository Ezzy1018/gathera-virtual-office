import React, { useState, useEffect, useRef } from "react";
import { sendSocketMessage, onSocketMessage } from "../net/socket";
import { ServerMessage } from "../shared/types";
import { MAX_CHAT_LENGTH } from "../shared/config";

interface ChatMessageItem {
  id: string;
  fromId: string;
  fromName: string;
  scope: "room" | "nearby";
  text: string;
  ts: number;
}

export const ChatPanel: React.FC = () => {
  const [open, setOpen] = useState<boolean>(false);
  const [scope, setScope] = useState<"room" | "nearby">("room");
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [text, setText] = useState<string>("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = onSocketMessage((msg: ServerMessage) => {
      if (msg.t === "chat") {
        setMessages((prev) => [
          ...prev.slice(-99), // Keep max 100 in memory
          {
            id: `${msg.ts}-${Math.random()}`,
            fromId: msg.fromId,
            fromName: msg.fromName,
            scope: msg.scope,
            text: msg.text,
            ts: msg.ts,
          },
        ]);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    const cleanText = text.trim().slice(0, MAX_CHAT_LENGTH);
    sendSocketMessage({
      t: "chat",
      scope,
      text: cleanText,
    });
    setText("");
  };

  const filteredMessages = messages.filter((m) => m.scope === scope);

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setOpen((prev) => !prev)}
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          backgroundColor: "#1e293b",
          color: "#f8fafc",
          border: "1px solid rgba(255,255,255,0.15)",
          borderRadius: "10px",
          padding: "8px 14px",
          fontWeight: 600,
          fontSize: "13px",
          cursor: "pointer",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          gap: "6px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
        }}
      >
        💬 <span>{open ? "Close Chat" : "Chat"}</span>
      </button>

      {/* Chat Panel */}
      {open && (
        <div
          style={{
            position: "absolute",
            top: 60,
            right: 16,
            width: "320px",
            height: "450px",
            backgroundColor: "rgba(15, 23, 42, 0.92)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(255, 255, 255, 0.15)",
            borderRadius: "12px",
            display: "flex",
            flexDirection: "column",
            zIndex: 9999,
            overflow: "hidden",
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)",
          }}
        >
          {/* Header & Tabs */}
          <div style={{ padding: "12px", borderBottom: "1px solid rgba(255, 255, 255, 0.1)", display: "flex", gap: "8px" }}>
            <button
              onClick={() => setScope("room")}
              style={{
                flex: 1,
                padding: "6px",
                borderRadius: "6px",
                border: "none",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                backgroundColor: scope === "room" ? "#38bdf8" : "#334155",
                color: scope === "room" ? "#0f172a" : "#cbd5e1",
              }}
            >
              Room Chat
            </button>
            <button
              onClick={() => setScope("nearby")}
              style={{
                flex: 1,
                padding: "6px",
                borderRadius: "6px",
                border: "none",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                backgroundColor: scope === "nearby" ? "#38bdf8" : "#334155",
                color: scope === "nearby" ? "#0f172a" : "#cbd5e1",
              }}
            >
              Nearby Only
            </button>
          </div>

          {/* Message List */}
          <div style={{ flex: 1, padding: "12px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
            {filteredMessages.length === 0 ? (
              <div style={{ color: "#64748b", fontSize: "12px", textAlign: "center", marginTop: "20px" }}>
                No messages yet in {scope}
              </div>
            ) : (
              filteredMessages.map((m) => (
                <div key={m.id} style={{ fontSize: "12px", color: "#f8fafc" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
                    <span style={{ fontWeight: "bold", color: "#38bdf8" }}>{m.fromName}</span>
                    <span style={{ fontSize: "10px", color: "#64748b" }}>
                      {new Date(m.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <div style={{ wordBreak: "break-word", color: "#cbd5e1" }}>{m.text}</div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Form */}
          <form onSubmit={handleSend} style={{ padding: "10px", borderTop: "1px solid rgba(255, 255, 255, 0.1)", display: "flex", gap: "6px" }}>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Send message to ${scope}...`}
              maxLength={MAX_CHAT_LENGTH}
              style={{
                flex: 1,
                padding: "8px 12px",
                backgroundColor: "#0f172a",
                border: "1px solid #334155",
                borderRadius: "6px",
                color: "#ffffff",
                fontSize: "12px",
                outline: "none",
              }}
            />
            <button
              type="submit"
              style={{
                backgroundColor: "#0284c7",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                padding: "0 12px",
                fontWeight: 600,
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              Send
            </button>
          </form>
        </div>
      )}
    </>
  );
};
