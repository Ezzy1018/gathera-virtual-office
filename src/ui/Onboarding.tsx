import React, { useState, useEffect } from "react";
import { getLocalAudio } from "../media/localMedia";
import { peerManager } from "../media/PeerManager";

interface OnboardingProps {
  onJoin: (name: string, avatarId: number) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onJoin }) => {
  const [name, setName] = useState<string>("");
  const [avatarId, setAvatarId] = useState<number>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const savedName = localStorage.getItem("gathera_name");
    const savedAvatar = localStorage.getItem("gathera_avatar");
    if (savedName) setName(savedName);
    if (savedAvatar) setAvatarId(parseInt(savedAvatar, 10) || 1);
  }, []);

  const handleJoin = async () => {
    if (!name.trim()) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      await getLocalAudio();
      peerManager.start();
    } catch (err: any) {
      console.warn("Microphone access notice:", err.message);
    }

    localStorage.setItem("gathera_name", name.trim());
    localStorage.setItem("gathera_avatar", avatarId.toString());

    setLoading(false);
    onJoin(name.trim(), avatarId);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.8)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10000,
        fontFamily: "'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "460px",
          backgroundColor: "#fef3c7",
          border: "4px solid #ffffff",
          borderRadius: "24px",
          overflow: "hidden",
          boxShadow: "0 25px 60px rgba(0, 0, 0, 0.4)",
          position: "relative",
        }}
      >
        {/* Striped Blue-and-White Awning Header */}
        <div
          style={{
            height: "56px",
            background: "repeating-linear-gradient(135deg, #0284c7, #0284c7 20px, #ffffff 20px, #ffffff 40px)",
            position: "relative",
            borderBottom: "4px solid #ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              background: "linear-gradient(180deg, #fef08a 0%, #fde047 100%)",
              border: "3px solid #ffffff",
              borderRadius: "9999px",
              padding: "4px 20px",
              fontSize: "15px",
              fontWeight: 900,
              color: "#78350f",
              boxShadow: "0 4px 12px rgba(234, 179, 8, 0.5)",
              letterSpacing: "0.5px",
            }}
          >
            🌸 GATHERA VIRTUAL OFFICE 🌸
          </div>
        </div>

        {/* Card Body */}
        <div style={{ padding: "28px" }}>
          {/* Welcome Text */}
          <div style={{ textAlign: "center", marginBottom: "20px" }}>
            <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#78350f", marginBottom: "4px" }}>
              Welcome, Adventurer! ✨
            </h2>
            <p style={{ color: "#92400e", fontSize: "13px", fontWeight: 600 }}>
              Set your name & avatar to enter the garden workspace.
            </p>
          </div>

          {/* Name Input */}
          <div style={{ marginBottom: "18px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 800, color: "#78350f", marginBottom: "6px" }}>
              YOUR NAME / 名字
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ankit Yadav"
              autoFocus
              style={{
                width: "100%",
                padding: "12px 16px",
                backgroundColor: "#ffffff",
                border: "2px solid #fde047",
                borderRadius: "12px",
                color: "#1e293b",
                fontSize: "14px",
                fontWeight: 700,
                outline: "none",
                boxShadow: "inset 0 2px 4px rgba(0,0,0,0.05)",
              }}
            />
          </div>

          {/* Avatar Selector */}
          <div style={{ marginBottom: "24px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 800, color: "#78350f", marginBottom: "8px" }}>
              CHOOSE AVATAR / 角色选择
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "8px" }}>
              {[1, 2, 3, 4, 5, 6].map((id) => (
                <button
                  key={id}
                  onClick={() => setAvatarId(id)}
                  style={{
                    height: "48px",
                    borderRadius: "12px",
                    border: avatarId === id ? "3px solid #0284c7" : "2px solid #fde047",
                    backgroundColor: avatarId === id ? "#bae6fd" : "#ffffff",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "20px",
                    boxShadow: avatarId === id ? "0 4px 12px rgba(2, 132, 199, 0.3)" : "none",
                    transition: "all 0.15s ease",
                  }}
                >
                  👤
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div style={{ color: "#ef4444", fontSize: "12px", fontWeight: 700, marginBottom: "16px", textAlign: "center" }}>
              ⚠️ {errorMsg}
            </div>
          )}

          {/* Golden Japanese Anime Join Button (一键进入) */}
          <button
            onClick={handleJoin}
            disabled={!name.trim() || loading}
            style={{
              width: "100%",
              padding: "14px",
              background: name.trim()
                ? "linear-gradient(180deg, #fef08a 0%, #facc15 50%, #eab308 100%)"
                : "#cbd5e1",
              color: name.trim() ? "#78350f" : "#94a3b8",
              fontWeight: 900,
              fontSize: "16px",
              border: "3px solid #ffffff",
              borderRadius: "9999px",
              cursor: name.trim() ? "pointer" : "not-allowed",
              boxShadow: name.trim()
                ? "0 8px 24px rgba(234, 179, 8, 0.5), inset 0 2px 0 rgba(255,255,255,0.9)"
                : "none",
              letterSpacing: "0.5px",
              transition: "all 0.15s ease",
            }}
          >
            {loading ? "CONNECTING..." : "✨ ENTER OFFICE / 一键进入 ✨"}
          </button>
        </div>
      </div>
    </div>
  );
};
