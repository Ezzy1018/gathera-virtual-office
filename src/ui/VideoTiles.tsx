import React from "react";
import { useAppStore } from "../state/store";
import { presence } from "../net/presence";

export const VideoTiles: React.FC = () => {
  const { players, isCamOn } = useAppStore();
  const me = presence.getMe();

  // Show only closest 4 players with cameras or in bubble
  const activePeers = players
    .filter((p) => p.distanceTiles <= 6 || p.cam)
    .sort((a, b) => a.distanceTiles - b.distanceTiles)
    .slice(0, 4);

  if (!isCamOn && activePeers.length === 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 75,
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        gap: "12px",
        zIndex: 8500,
        pointerEvents: "none",
      }}
    >
      {/* Self Video / Avatar Card */}
      {isCamOn && (
        <div
          style={{
            pointerEvents: "auto",
            width: "140px",
            height: "95px",
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            backdropFilter: "blur(12px)",
            border: "2px solid #38bdf8",
            borderRadius: "12px",
            overflow: "hidden",
            position: "relative",
            boxShadow: "0 8px 20px rgba(0,0,0,0.4)",
          }}
        >
          <div
            style={{
              position: "absolute",
              bottom: 4,
              left: 6,
              fontSize: "11px",
              fontWeight: 700,
              color: "#ffffff",
              backgroundColor: "rgba(0,0,0,0.6)",
              padding: "2px 6px",
              borderRadius: "4px",
            }}
          >
            {me?.name || "You"} (Self)
          </div>
        </div>
      )}

      {/* Peer Cards */}
      {activePeers.map((peer) => (
        <div
          key={peer.id}
          style={{
            pointerEvents: "auto",
            width: "140px",
            height: "95px",
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            backdropFilter: "blur(12px)",
            border: peer.cam ? "2px solid #10b981" : "1px solid rgba(255,255,255,0.15)",
            borderRadius: "12px",
            overflow: "hidden",
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 8px 20px rgba(0,0,0,0.4)",
          }}
        >
          {/* Avatar Fallback Card if Cam is Off */}
          {!peer.cam && (
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  backgroundColor: "#0284c7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "18px",
                  margin: "0 auto 4px auto",
                }}
              >
                👤
              </div>
            </div>
          )}

          <div
            style={{
              position: "absolute",
              bottom: 4,
              left: 6,
              fontSize: "11px",
              fontWeight: 700,
              color: "#ffffff",
              backgroundColor: "rgba(0,0,0,0.6)",
              padding: "2px 6px",
              borderRadius: "4px",
            }}
          >
            {peer.name}
          </div>

          {peer.muted && (
            <div
              style={{
                position: "absolute",
                top: 4,
                right: 6,
                fontSize: "12px",
                backgroundColor: "rgba(239, 68, 68, 0.8)",
                borderRadius: "50%",
                width: "20px",
                height: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              🔇
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
