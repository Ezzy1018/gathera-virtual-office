import React, { useState, useEffect } from "react";
import { setMuted, getMuted } from "../media/localMedia";
import { sendSocketMessage } from "../net/socket";
import { useAppStore } from "../state/store";

export const Toolbar: React.FC = () => {
  const {
    isMuted,
    setIsMuted,
    isCamOn,
    setIsCamOn,
    isHandRaised,
    setIsHandRaised,
    isGhost,
    setIsGhost,
    activeSidebar,
    toggleSidebar,
    unreadChatCount,
    players,
    showToast,
  } = useAppStore();

  const [showReactions, setShowReactions] = useState<boolean>(false);

  const toggleMute = () => {
    const next = !isMuted;
    setMuted(next);
    setIsMuted(next);
    sendSocketMessage({ t: "flags", muted: next });
    showToast(next ? "Microphone muted 🔇" : "Microphone unmuted 🎙️");
  };

  const toggleCam = () => {
    const next = !isCamOn;
    setIsCamOn(next);
    sendSocketMessage({ t: "flags", cam: next });
    showToast(next ? "Camera turned on 📹" : "Camera turned off");
  };

  const toggleHand = () => {
    const next = !isHandRaised;
    setIsHandRaised(next);
    sendSocketMessage({ t: "flags", handRaised: next });
    showToast(next ? "Hand raised ✋" : "Hand lowered");
  };

  const toggleGhostMode = () => {
    const next = !isGhost;
    setIsGhost(next);
    sendSocketMessage({ t: "flags", ghost: next });
    showToast(next ? "Ghost mode enabled 👻" : "Ghost mode disabled");
  };

  const sendReaction = (emoji: string) => {
    sendSocketMessage({ t: "reaction", emoji });
    setShowReactions(false);
    showToast(`Reacted ${emoji}`);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA") {
        return;
      }
      if (e.code === "KeyM") {
        toggleMute();
      } else if (e.code === "KeyH") {
        toggleHand();
      } else if (e.code === "KeyG") {
        toggleGhostMode();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMuted, isHandRaised, isGhost]);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 20,
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        zIndex: 9500,
        pointerEvents: "none",
        fontFamily: "'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* Reaction Popover */}
      {showReactions && (
        <div
          style={{
            pointerEvents: "auto",
            marginBottom: 12,
            background: "linear-gradient(180deg, #fef08a 0%, #fde047 100%)",
            border: "3px solid #ffffff",
            borderRadius: "9999px",
            padding: "8px 16px",
            display: "flex",
            gap: "12px",
            boxShadow: "0 10px 25px rgba(234, 179, 8, 0.4)",
            animation: "fadeIn 0.15s ease-out",
          }}
        >
          {["❤️", "👍", "👏", "🎉", "👋", "🔥", "🌸", "⭐"].map((emoji) => (
            <button
              key={emoji}
              onClick={() => sendReaction(emoji)}
              style={{
                background: "none",
                border: "none",
                fontSize: "22px",
                cursor: "pointer",
                padding: "2px",
                transition: "transform 0.15s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.4)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Main Anime Game Toolbar */}
      <div
        style={{
          pointerEvents: "auto",
          background: "linear-gradient(180deg, #bae6fd 0%, #7dd3fc 100%)",
          border: "3px solid #ffffff",
          borderRadius: "9999px",
          padding: "8px 16px",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          boxShadow: "0 15px 35px rgba(2, 132, 199, 0.4), inset 0 2px 0 rgba(255,255,255,0.9)",
        }}
      >
        {/* Mute Button (Gold / Pink Gradient Pill) */}
        <button
          onClick={toggleMute}
          title="Toggle Mute (M)"
          style={{
            background: isMuted
              ? "linear-gradient(180deg, #f87171 0%, #ef4444 100%)"
              : "linear-gradient(180deg, #4ade80 0%, #22c55e 100%)",
            color: "#ffffff",
            border: "2px solid #ffffff",
            borderRadius: "9999px",
            padding: "8px 18px",
            fontWeight: 800,
            fontSize: "13px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            boxShadow: isMuted
              ? "0 4px 14px rgba(239, 68, 68, 0.4)"
              : "0 4px 14px rgba(34, 197, 94, 0.4)",
            transition: "all 0.15s ease",
          }}
        >
          <span>{isMuted ? "🔇" : "🎙️"}</span>
          <span>{isMuted ? "Muted" : "Unmuted"}</span>
        </button>

        {/* Cam Button */}
        <button
          onClick={toggleCam}
          title="Toggle Camera"
          style={{
            background: isCamOn
              ? "linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)"
              : "linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)",
            color: isCamOn ? "#ffffff" : "#0f172a",
            border: "2px solid #ffffff",
            borderRadius: "9999px",
            padding: "8px 16px",
            fontWeight: 800,
            fontSize: "13px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
        >
          <span>📹</span>
          <span>{isCamOn ? "Cam On" : "Cam Off"}</span>
        </button>

        <div style={{ width: "2px", height: "22px", backgroundColor: "#38bdf8" }} />

        {/* Reaction Picker Button */}
        <button
          onClick={() => setShowReactions((prev) => !prev)}
          title="Reactions"
          style={{
            background: "linear-gradient(180deg, #fef08a 0%, #fde047 100%)",
            color: "#854d0e",
            border: "2px solid #ffffff",
            borderRadius: "50%",
            width: "40px",
            height: "40px",
            fontSize: "18px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 12px rgba(234, 179, 8, 0.4)",
          }}
        >
          🌸
        </button>

        {/* Hand Raise Button */}
        <button
          onClick={toggleHand}
          title="Raise Hand (H)"
          style={{
            background: isHandRaised
              ? "linear-gradient(180deg, #fef08a 0%, #fbbf24 100%)"
              : "linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)",
            color: isHandRaised ? "#78350f" : "#475569",
            border: "2px solid #ffffff",
            borderRadius: "50%",
            width: "40px",
            height: "40px",
            fontSize: "18px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
        >
          ✋
        </button>

        {/* Ghost Mode Button */}
        <button
          onClick={toggleGhostMode}
          title="Ghost Mode (G)"
          style={{
            background: isGhost
              ? "linear-gradient(180deg, #e9d5ff 0%, #c084fc 100%)"
              : "linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)",
            color: isGhost ? "#581c87" : "#475569",
            border: "2px solid #ffffff",
            borderRadius: "50%",
            width: "40px",
            height: "40px",
            fontSize: "18px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
        >
          👻
        </button>

        <div style={{ width: "2px", height: "22px", backgroundColor: "#38bdf8" }} />

        {/* Teammates Button */}
        <button
          onClick={() => toggleSidebar("participants")}
          title="Participants"
          style={{
            background: activeSidebar === "participants"
              ? "linear-gradient(180deg, #0284c7 0%, #0369a1 100%)"
              : "linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)",
            color: activeSidebar === "participants" ? "#ffffff" : "#0f172a",
            border: "2px solid #ffffff",
            borderRadius: "9999px",
            padding: "8px 14px",
            fontWeight: 800,
            fontSize: "12px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
        >
          👥 <span>{players.length + 1}</span>
        </button>

        {/* Chat Button */}
        <button
          onClick={() => toggleSidebar("chat")}
          title="Chat"
          style={{
            position: "relative",
            background: activeSidebar === "chat"
              ? "linear-gradient(180deg, #0284c7 0%, #0369a1 100%)"
              : "linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)",
            color: activeSidebar === "chat" ? "#ffffff" : "#0f172a",
            border: "2px solid #ffffff",
            borderRadius: "9999px",
            padding: "8px 14px",
            fontWeight: 800,
            fontSize: "12px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
        >
          💬 <span>Chat</span>
          {unreadChatCount > 0 && (
            <span
              style={{
                backgroundColor: "#ef4444",
                color: "#ffffff",
                fontSize: "10px",
                fontWeight: 900,
                borderRadius: "9999px",
                padding: "2px 6px",
                position: "absolute",
                top: -5,
                right: -5,
                border: "2px solid #ffffff",
              }}
            >
              {unreadChatCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
