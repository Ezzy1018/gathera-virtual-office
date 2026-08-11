import React, { useState } from "react";
import { PhaserGame } from "./game/PhaserGame";
import { DebugOverlay } from "./ui/DebugOverlay";
import { TopBar } from "./ui/TopBar";
import { VideoTiles } from "./ui/VideoTiles";
import { Toolbar } from "./ui/Toolbar";
import { ParticipantList } from "./ui/ParticipantList";
import { ChatPanel } from "./ui/ChatPanel";
import { Onboarding } from "./ui/Onboarding";
import { Toast } from "./ui/Toast";
import { sendSocketMessage } from "./net/socket";

export const App: React.FC = () => {
  const [joined, setJoined] = useState<boolean>(false);

  const handleJoin = (name: string, avatarId: number) => {
    setJoined(true);
    sendSocketMessage({ t: "join", name, avatarId });
  };

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative", overflow: "hidden" }}>
      {!joined && <Onboarding onJoin={handleJoin} />}
      {joined && (
        <>
          <TopBar />
          <VideoTiles />
          <DebugOverlay />
          <ParticipantList />
          <ChatPanel />
          <Toolbar />
          <Toast />
        </>
      )}
      <PhaserGame />
    </div>
  );
};

export default App;
