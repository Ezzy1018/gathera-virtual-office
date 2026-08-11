# Phase 5 — Product Layer (Make It Usable)

**Goal of this phase:** turn a working prototype into something a teammate can open from a link and use without you standing behind them explaining it.

**The bar for this phase:** someone who has never seen it joins from a link and is talking to another person within 30 seconds, with no explanation from you.

**Effort:** 12 to 18 hours.

## P5.1 Real onboarding

**Goal:** a first screen that gets identity, device permission and confidence sorted in one pass.

**Files:** `src/ui/Onboarding.tsx`

**Instructions:** replace the ugly gate from P3.2 with a proper card containing, in this exact order:

1. **Name input.** Autofocus it. Pre fill from localStorage if a name was saved before.
2. **Avatar picker.** Six character portraits in a row. Clicking selects. One is selected by default so nobody is blocked here.
3. **Device preview.** Your own camera feed in a small box, plus a live microphone level meter. **This is the highest value element on the screen.** Seeing your own face and your own level bar move answers "is my stuff working" before you join, which is where most video call anxiety lives.
4. **Device pickers.** Dropdowns for microphone and camera, populated from `navigator.mediaDevices.enumerateDevices()`. Save the choice to localStorage.
5. **Two toggles**, join with microphone on and join with camera on. Both **default to off**.
6. **One primary button**, "Join office". Disabled until a name is entered.

**Rules:**

- Request permissions when this screen mounts, not on page load, and explain why in one short line above the preview.
- If permission is denied, keep the join button working with audio disabled rather than blocking entry entirely. Let people in.
- Enter key submits.

**Acceptance test:** hand a laptop to someone who has never seen it. They should get through this screen without asking a single question.

**Commit:** `feat: add full onboarding screen`

## P5.2 Remember me

**Goal:** returning is one click.

**Files:** `src/ui/Onboarding.tsx`, `src/state/store.ts`

**Instructions:**

- Save name, avatarId, preferred device ids and the two toggles to localStorage under a single key such as `gather-clone-identity`.
- On return, pre fill everything and change the button to "Rejoin as Ankit", plus a small "not you?" link that clears storage.
- **Wrap every localStorage read in a try catch and validate the parsed shape.** Corrupted or outdated localStorage from an earlier build crashing the app on load is a real and very annoying bug.

**Acceptance test:** join, close the tab, reopen. Everything is pre filled and the button says rejoin.

**Commit:** `feat: persist identity in localstorage`

## P5.3 Chat

**Goal:** text for links, names, and for people who cannot talk right now.

**Files:** `src/ui/ChatPanel.tsx`, `party/server.ts`, `src/state/store.ts`

**Instructions:**

- A collapsible panel on the right. Toggle it with a toolbar button and with the `T` key.
- Two scopes selected by a small tab control:
    - **Room:** everyone in the space.
    - **Nearby:** only the people currently in your bubble. Compute the recipient list client side and send it with the message so the server can target it.
- Each message shows the avatar portrait, the name, the text, and a relative timestamp.
- Auto scroll to the bottom on new messages, **but only if the user is already scrolled to the bottom.** Yanking someone away from history they are reading is infuriating.
- Autolink URLs. Escape everything else. **Never render user text as HTML.**
- Enforce `MAX_CHAT_LENGTH` on both client and server. Client only validation is not validation.
- Show an unread count badge when the panel is closed.
- Keep the last 100 messages in memory only. No persistence in v1.
- **While the chat input has focus, disable all game keybinds.** Otherwise typing moves your avatar around and mutes you. Handle this with a global "input focused" flag in the store.

**Acceptance test:** send messages both ways. Type the letter W in chat and confirm your avatar does not move.

**Commit:** `feat: add room and nearby chat`

## P5.4 Participant list

**Goal:** see who is in the space and get to them.

**Files:** `src/ui/ParticipantList.tsx`

**Instructions:**

- A panel listing everyone, sorted with people in your bubble first, then everyone else alphabetically.
- Each row: avatar portrait, name, microphone state icon, camera state icon, and the zone name if they are in one.
- **Clicking a row pans the camera to that person** for about a second, then returns to following you. Do not teleport. Panning shows you where they are, which is the actual thing you wanted to know.
- Show the total count in the header.
- Mark yourself clearly.

**Acceptance test:** with four people spread across the map, click each one and confirm the camera pans and returns.

**Commit:** `feat: add participant list`

## P5.5 Ghost mode

**Goal:** be present without being pulled into conversations.

**Files:** `src/ui/Toolbar.tsx`, `src/media/proximity.ts`, `src/game/RemotePlayer.ts`

**Instructions:**

- A toolbar toggle. Sets the `ghost` flag and broadcasts it.
- `shouldConnect` already returns false if either side is a ghost, from P3.3. Verify that, do not reimplement it.
- Render ghosts at roughly 40 percent alpha with a dashed name label so the state is obvious to everyone.
- Ghosts can still walk around, still read chat, and still send chat. They just carry no audio or video in either direction.
- Show a persistent banner to the ghost themselves reading something like "Ghost mode: nobody can hear you". **Forgetting you are in ghost mode and wondering why nobody responds is a guaranteed support ticket.**

**Acceptance test:** two tabs. Enable ghost in one. Walk them right on top of each other. Zero audio in both directions.

**Commit:** `feat: add ghost mode`

## P5.6 Host controls

**Goal:** a way to deal with a stuck or disruptive person.

**Files:** `party/server.ts`, `src/ui/ParticipantList.tsx`

**Instructions:**

- The first person to join a room is the host. If the host leaves, hosting passes to the longest connected remaining person.
- Host only actions on each participant row: **force mute** and **remove from space**.
- **Enforce both on the server, not the client.** The server sends a `forceMute` message to the target and updates their state, and closes the connection on a kick. Client side only enforcement is not enforcement.
- Show the target a clear message explaining what happened. Silent muting is worse than the disruption.
- Show a small host badge next to the host's name.
- Keep this minimal. You are building for your own team, not moderating a public platform.

**Acceptance test:** as host, force mute another tab and confirm their microphone actually stops and they see why.

**Commit:** `feat: add host controls`

## P5.7 Connection resilience

**Goal:** wifi hiccups do not require a page refresh.

**Files:** `src/net/socket.ts`, `src/media/PeerManager.ts`, `src/ui/Toolbar.tsx`

**Instructions:**

- Show connection status in the toolbar with three states: connected, reconnecting, disconnected.
- On disconnect, show a non blocking banner reading "Reconnecting..." and destroy all peer connections. Do not leave the app pretending everything is fine.
- On reconnect, rejoin automatically and let PeerManager rebuild connections naturally from proximity. **Do not try to preserve the old peer connections across a socket drop.** Rebuilding is fast and reliable, restoring is neither.
- After several failed attempts, show a full screen "Connection lost" state with a reload button.
- Handle the `visibilitychange` event. When a tab is backgrounded for a long time, browsers throttle timers and your heartbeat may lag. On becoming visible again, immediately ping and verify the socket is alive.
- **Cloudflare closes idle WebSockets after 100 seconds on the free plan.** Your `HEARTBEAT_MS` of 5 seconds already prevents this, but if you ever change that number, remember why it exists.

**Acceptance test:** turn wifi off for 20 seconds while in the space, then turn it back on. The app recovers completely with no refresh and audio comes back automatically.

**Commit:** `feat: add reconnect handling`

## P5.8 Edge states

**Goal:** nothing ever shows a blank screen or a raw error.

**Files:** `src/App.tsx`, `src/ui/Onboarding.tsx`

**Instructions:** handle every one of these explicitly:

| Situation | What to show |
| --- | --- |
| Alone in the space | A friendly line, and the invite link ready to copy |
| Map fails to load | Clear error with a reload button, not a black canvas |
| No microphone on the device | Let them in as a listener, explain the state |
| Permission denied | Explain how to fix it in Chrome's address bar, with a retry button |
| Browser is not Chromium based | An upfront notice that Chrome or Edge is required |
| Mobile browser | A polite "desktop only for now" screen. Do not half support mobile |
| Room is full past a person cap | A clear message rather than a broken join |

Also add a React error boundary around the whole app that shows a reload button instead of a white screen.

**Acceptance test:** deliberately trigger each row above. None of them produce a blank screen or a raw stack trace.

**Commit:** `feat: handle empty and error states`

## P5.9 The polish pass

**Goal:** it looks intentional rather than assembled.

**Files:** UI files and CSS

**This is your phase. You are a designer, so spend real time here.**

- **Commit to the contrast.** Pixel art world, modern flat non pixel UI chrome. Do not use a pixel font in the interface. That is the single decision that makes this look 2026 instead of 2016.
- One type scale, one spacing scale, one accent colour. Write them as CSS variables and use nothing outside them.
- Every interactive element gets a hover state and a focus ring. Keyboard users exist.
- Every state change gets a transition of roughly 150 to 200 milliseconds. Nothing should snap.
- Panels float above the canvas with a soft shadow and a slightly translucent background so the world stays visible behind them.
- **Sweat the bubble ring.** It is the signature visual of the entire product. Soft, warm, low opacity, slowly pulsing. This is the screenshot people will share.
- Add a copyable invite link button in the toolbar.
- Add a keyboard shortcut help panel behind the `?` key.
- Set a proper page title, a favicon, and Open Graph tags so the shared link previews nicely.

**Acceptance test:** take a screenshot. Would you post it? If not, keep going.

**Commit:** `feat: visual polish pass`

## P5.10 The real usage test

**Goal:** find out whether it is actually good.

**Instructions:** run a genuine 30 minute work session in it with your team. Not a demo. An actual meeting or co working block that would have happened anyway.

Watch for, and write down:

- Where people got confused with no prompting
- Whether anyone used the private rooms naturally
- Whether anyone moved their avatar for a social reason rather than a functional one, which is the strongest signal you have built the right thing
- What they complained about
- Whether anyone asked to use it again

**Acceptance test:** the session happens and you have a written list of observations.

**Commit:** `test: first real team session`

## Phase 5 done checklist

- [ ]  A new person joins from a link and is talking within 30 seconds unaided
- [ ]  Identity persists across sessions
- [ ]  Chat works in both scopes and does not fight the game keybinds
- [ ]  The participant list pans the camera to people
- [ ]  Ghost mode is airtight in both directions
- [ ]  Host force mute and kick are enforced server side
- [ ]  The app fully recovers from 20 seconds of no wifi
- [ ]  Every edge state from P5.8 is handled
- [ ]  You would happily post a screenshot of it
- [ ]  One real 30 minute team session has happened
- [ ]  Zero console errors
- [ ]  `NOTES.md` updated

<aside>
🛑

Stop here and check the kill criteria in section 11 of the parent plan. If your team has not voluntarily used this twice in the two weeks after this phase, Phase 6 is not the answer. The answer is that this is a craft project, which is a completely fine thing for it to be, as long as you know that is what you are doing.

</aside>