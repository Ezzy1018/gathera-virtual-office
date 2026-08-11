import React, { useState } from "react";
import { useAppStore } from "../state/store";
import { sendSocketMessage } from "../net/socket";
import { presence } from "../net/presence";

export const ParticipantList: React.FC = () => {
  const { activeSidebar, toggleSidebar, players, myId } = useAppStore();
  const [search, setSearch] = useState<string>("");

  if (activeSidebar !== "participants") return null;

  const me = presence.getMe();
  const isHost = me?.isHost || false;

  const filteredPlayers = players.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const bubblePlayers = filteredPlayers.filter((p) => p.distanceTiles <= 6);
  const otherPlayers = filteredPlayers.filter((p) => p.distanceTiles > 6);

  const handleForceMute = (targetId: string) => {
    sendSocketMessage({ t: "host", action: "mute", target: targetId });
  };

  const handleKick = (targetId: string) => {
    sendSocketMessage({ t: "host", action: "kick", target: targetId });
  };

  return (
    <div
      style={{
        position: "absolute",
        top: 75,
        right: 16,
        bottom: 90,
        width: "320px",
        backgroundColor: "rgba(15, 23, 42, 0.92)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(255, 255, 255, 0.15)",
        borderRadius: "16px",
        display: "flex",
        flexDirection: "column",
        zIndex: 9000,
        overflow: "hidden",
        boxShadow: "0 20px 40px rgba(0, 0, 0, 0.5)",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "14px 16px",
          borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ fontWeight: 700, fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
          👥 <span>Participants ({players.length + 1})</span>
        </div>
        <button
          onClick={() => toggleSidebar("participants")}
          style={{
            background: "none",
            border: "none",
            color: "#94a3b8",
            fontSize: "18px",
            cursor: "pointer",
          }}
        >
          ✕
        </button>
      </div>

      {/* Search Bar */}
      <div style={{ padding: "12px 16px", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search teammates..."
          style={{
            width: "100%",
            padding: "8px 12px",
            backgroundColor: "#0f172a",
            border: "1px solid #334155",
            borderRadius: "8px",
            color: "#ffffff",
            fontSize: "12px",
            outline: "none",
          }}
        />
      </div>

      {/* Roster Sections */}
      <div style={{ flex: 1, padding: "12px 16px", overflowY: "auto" }}>
        {/* Self Entry */}
        <div style={{ marginBottom: "16px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: "8px" }}>
            You
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "rgba(56, 189, 248, 0.1)",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              borderRadius: "8px",
              padding: "10px 12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "50%",
                  backgroundColor: "#0284c7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "14px",
                }}
              >
                👤
              </div>
              <span style={{ fontWeight: 600, fontSize: "13px" }}>{me?.name || "You"}</span>
            </div>
            {isHost && (
              <span style={{ fontSize: "10px", backgroundColor: "#f59e0b", color: "#0f172a", fontWeight: 800, padding: "2px 6px", borderRadius: "4px" }}>
                HOST
              </span>
            )}
          </div>
        </div>

        {/* In Your Bubble Section */}
        {bubblePlayers.length > 0 && (
          <div style={{ marginBottom: "16px" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "#34d399", textTransform: "uppercase", marginBottom: "8px" }}>
              In Your Audio Bubble ({bubblePlayers.length})
            </div>
            {bubblePlayers.map((p) => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  backgroundColor: "rgba(255, 255, 255, 0.04)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  marginBottom: "6px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>👤</span>
                  <span style={{ fontWeight: 500, fontSize: "13px" }}>{p.name}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "11px", color: "#38bdf8" }}>{p.distanceTiles.toFixed(1)}t</span>
                  {isHost && (
                    <button
                      onClick={() => handleForceMute(p.id)}
                      title="Mute player"
                      style={{ background: "none", border: "none", cursor: "pointer", fontSize: "12px" }}
                    >
                      🔇
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Other Teammates */}
        <div>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: "8px" }}>
            Others in Office ({otherPlayers.length})
          </div>
          {otherPlayers.length === 0 ? (
            <div style={{ fontSize: "12px", color: "#64748b", fontStyle: "italic" }}>
              No other players in office
            </div>
          ) : (
            otherPlayers.map((p) => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  backgroundColor: "rgba(255, 255, 255, 0.02)",
                  border: "1px solid rgba(255, 255, 255, 0.05)",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  marginBottom: "6px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>👤</span>
                  <span style={{ fontWeight: 500, fontSize: "13px", color: "#94a3b8" }}>{p.name}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>{p.distanceTiles.toFixed(1)}t</span>
                  {isHost && (
                    <button
                      onClick={() => handleKick(p.id)}
                      title="Kick player"
                      style={{ background: "none", border: "none", cursor: "pointer", fontSize: "12px" }}
                    >
                      🚫
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
