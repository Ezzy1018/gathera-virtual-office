import React, { useState, useEffect } from "react";
import { useAppStore } from "../state/store";

export const TopBar: React.FC = () => {
  const { currentZone, connectionStatus, showToast } = useAppStore();
  const [timeStr, setTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const copyInviteLink = () => {
    navigator.clipboard.writeText(window.location.href);
    showToast("Invite link copied to clipboard! ✨ 📋");
  };

  return (
    <div
      style={{
        position: "absolute",
        top: 14,
        left: 16,
        right: 16,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        pointerEvents: "none",
        zIndex: 9000,
        fontFamily: "'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
      }}
    >
      {/* Left Header Card with Awning Texture & Ribbon Label */}
      <div
        style={{
          pointerEvents: "auto",
          background: "linear-gradient(180deg, #bae6fd 0%, #7dd3fc 100%)",
          border: "2px solid #ffffff",
          borderRadius: "16px",
          padding: "6px 14px",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          boxShadow: "0 8px 24px rgba(2, 132, 199, 0.3), inset 0 2px 0 rgba(255,255,255,0.8)",
        }}
      >
        {/* Ribbon Header Badge */}
        <div
          style={{
            background: "linear-gradient(135deg, #0284c7, #0369a1)",
            color: "#ffffff",
            fontWeight: 800,
            fontSize: "13px",
            padding: "4px 12px",
            borderRadius: "9999px",
            letterSpacing: "0.5px",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
          }}
        >
          <span>🚩</span>
          <span>GATHERA</span>
        </div>

        {/* Zone Badge Pill */}
        <div
          style={{
            fontSize: "12px",
            fontWeight: 700,
            color: currentZone ? "#065f46" : "#1e3a8a",
            backgroundColor: currentZone ? "#a7f3d0" : "#e0f2fe",
            border: currentZone ? "1px solid #34d399" : "1px solid #7dd3fc",
            padding: "4px 10px",
            borderRadius: "9999px",
            display: "flex",
            alignItems: "center",
            gap: "5px",
          }}
        >
          <span>{currentZone ? "☕" : "🌿"}</span>
          <span>{currentZone ? currentZone : "Garden Office"}</span>
        </div>

        {/* Status Dot */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            fontSize: "12px",
            fontWeight: 700,
            color: "#0369a1",
          }}
        >
          <span
            style={{
              width: "10px",
              height: "10px",
              borderRadius: "50%",
              backgroundColor: connectionStatus === "connected" ? "#22c55e" : "#f59e0b",
              boxShadow: connectionStatus === "connected" ? "0 0 10px #22c55e" : "none",
            }}
          />
          <span style={{ textTransform: "capitalize" }}>{connectionStatus}</span>
        </div>
      </div>

      {/* Right Anime Game Counters (Coins, Gems, Share, Clock) */}
      <div
        style={{
          pointerEvents: "auto",
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        {/* Coin Pill */}
        <div
          style={{
            background: "linear-gradient(180deg, #fef08a 0%, #fde047 100%)",
            border: "2px solid #ffffff",
            borderRadius: "9999px",
            padding: "4px 12px",
            fontSize: "12px",
            fontWeight: 800,
            color: "#854d0e",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            boxShadow: "0 4px 12px rgba(234, 179, 8, 0.3)",
          }}
        >
          <span>🪙</span>
          <span>15000</span>
        </div>

        {/* Gem Pill */}
        <div
          style={{
            background: "linear-gradient(180deg, #bae6fd 0%, #38bdf8 100%)",
            border: "2px solid #ffffff",
            borderRadius: "9999px",
            padding: "4px 12px",
            fontSize: "12px",
            fontWeight: 800,
            color: "#0c4a6e",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            boxShadow: "0 4px 12px rgba(14, 165, 233, 0.3)",
          }}
        >
          <span>💎</span>
          <span>15000</span>
        </div>

        {/* Copy Invite Link */}
        <button
          onClick={copyInviteLink}
          style={{
            background: "linear-gradient(135deg, #0ea5e9, #0284c7)",
            color: "#ffffff",
            border: "2px solid #ffffff",
            borderRadius: "9999px",
            padding: "6px 14px",
            fontSize: "12px",
            fontWeight: 800,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            boxShadow: "0 4px 14px rgba(2, 132, 199, 0.4)",
            transition: "all 0.15s ease",
          }}
        >
          <span>✨</span>
          <span>Invite</span>
        </button>

        {/* Clock */}
        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.85)",
            backdropFilter: "blur(12px)",
            border: "2px solid rgba(255, 255, 255, 0.3)",
            color: "#f8fafc",
            borderRadius: "9999px",
            padding: "5px 12px",
            fontSize: "12px",
            fontWeight: 700,
          }}
        >
          🕒 {timeStr}
        </div>
      </div>
    </div>
  );
};
