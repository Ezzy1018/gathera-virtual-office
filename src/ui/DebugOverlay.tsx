import React, { useState, useEffect } from "react";
import { useAppStore } from "../state/store";

export const DebugOverlay: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(true);
  const { myId, connectionStatus, players, currentZone } = useAppStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "`" || e.key === "~") {
        setVisible((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!visible) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 12,
        left: 12,
        backgroundColor: "rgba(15, 23, 42, 0.85)",
        backdropFilter: "blur(8px)",
        color: "#f8fafc",
        padding: "12px 16px",
        borderRadius: "8px",
        fontFamily: "monospace",
        fontSize: "12px",
        zIndex: 9999,
        border: "1px solid rgba(255, 255, 255, 0.1)",
        pointerEvents: "none",
        minWidth: "220px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
      }}
    >
      <div style={{ fontWeight: "bold", color: "#38bdf8", marginBottom: 6 }}>
        ⚙️ GATHERA DEBUG OVERLAY
      </div>
      <div>
        Status:{" "}
        <span
          style={{
            color:
              connectionStatus === "connected"
                ? "#4ade80"
                : connectionStatus === "connecting"
                ? "#facc15"
                : "#f87171",
            fontWeight: "bold",
          }}
        >
          {connectionStatus}
        </span>
      </div>
      <div>ID: {myId ? `${myId.slice(0, 8)}...` : "None"}</div>
      <div>Zone: {currentZone || "Open Area"}</div>

      <hr style={{ borderColor: "rgba(255,255,255,0.1)", margin: "8px 0" }} />

      <div style={{ fontWeight: "bold", marginBottom: 4 }}>
        Nearby Players ({players.length}):
      </div>
      {players.length === 0 ? (
        <div style={{ color: "#94a3b8", fontStyle: "italic" }}>No other players nearby</div>
      ) : (
        players.map((p) => (
          <div key={p.id} style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{p.name}:</span>
            <span style={{ color: "#38bdf8" }}>{p.distanceTiles.toFixed(1)} tiles</span>
          </div>
        ))
      )}

      <div style={{ marginTop: 8, fontSize: "10px", color: "#64748b" }}>
        Press ` (backtick) to toggle overlay
      </div>
    </div>
  );
};
