import React from "react";
import { useAppStore } from "../state/store";

export const Toast: React.FC = () => {
  const toastMessage = useAppStore((state) => state.toastMessage);

  if (!toastMessage) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 75,
        left: "50%",
        transform: "translateX(-50%)",
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        backdropFilter: "blur(16px)",
        border: "1px solid rgba(56, 189, 248, 0.4)",
        color: "#f8fafc",
        padding: "10px 20px",
        borderRadius: "9999px",
        fontSize: "13px",
        fontWeight: 600,
        zIndex: 10000,
        boxShadow: "0 10px 30px -5px rgba(56, 189, 248, 0.3)",
        animation: "fadeIn 0.2s ease-out",
      }}
    >
      {toastMessage}
    </div>
  );
};
