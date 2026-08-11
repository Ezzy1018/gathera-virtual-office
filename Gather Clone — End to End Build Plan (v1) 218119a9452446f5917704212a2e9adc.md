# Gather Clone — End to End Build Plan (v1)

<aside>
⚠️

Read section 1 before anything else. There is a contradiction in the brief that changes what this project actually is.

</aside>

## 1. The blunt read

You said: internal tool for my own team, 5 to 8 people, zero budget, no coding ability, no deadline but wanted yesterday.

Here is the problem with that framing. Gather's own free tier covers up to 10 concurrent users in a space. Your stated need is 5 to 8. So as a pure "my team needs a virtual office" decision, building this is economically irrational. You would spend six weeks rebuilding something you can have in six minutes for zero rupees.

So this project is not really about the virtual office. It is one of three things, and you should be honest with yourself about which:

1. **A craft project.** You want to build a hard realtime multiplayer thing because it is interesting and it levels you up. Completely valid. Best reason on this list.
2. **A product seed.** "Internal tool" is the safe way to say "I want to see if this could be a product later." Also valid, but it changes architecture decisions today.
3. **A portfolio flex.** A live pixel office with your team walking around is a genuinely strong artefact for a product designer who claims technical depth.

The plan below assumes it is 1 and 2 together. If it is purely "my team needs a space next week", stop reading and go use Gather free, or self host WorkAdventure.

The second thing to name: **you said you don't know code.** That is the single biggest risk in this whole document, bigger than WebRTC. Vibe coding gets you 70 percent of the way fast and then you hit a bug that the model cannot see, in a system you cannot read, and the project dies there. Section 7 exists entirely to keep you alive past that wall. Do not skip it.

Third: **pixel art plus modern minimal is a contradiction.** Gather looks the way it does partly because pixel art hides low fidelity. If you want modern and minimal, pixel art fights you. My recommendation is pixel art for the world and floor, clean modern flat UI for every panel, button and overlay floating above it. Pixel world, non pixel chrome. That is the look that reads as "2026 Gather" instead of "2021 Gather."

## 2. What we are actually building

One sentence: **a browser only pixel office where 5 to 8 people walk around a map and automatically hear and see each other when they get close.**

That is the entire product. Everything else is decoration.

The core loop you must nail:

1. Open a link.
2. Pick a name and an avatar.
3. Spawn on a map.
4. Walk with arrow keys.
5. Walk near someone. Audio fades in. Their video tile appears.
6. Walk away. It fades out.
7. Step into a meeting room. Only that room hears you.

If steps 1 to 7 feel smooth and never break, you have shipped a real product. If they stutter, echo, or drop, no amount of features saves you.

## 3. Scope

**In v1**

- One persistent space, joined by URL.
- Guest identity: name plus avatar picker, stored in local storage. No accounts.
- Tile based pixel map with collision.
- Avatar movement with 4 directional walk animation.
- Realtime position sync for up to 10 people.
- Proximity audio with distance based volume falloff.
- Proximity video, capped at 4 visible tiles.
- Private zones: step into a room, the room becomes the audio boundary.
- Text chat: room wide plus nearby.
- Screen share to your current bubble.
- Mute, camera off, and a "do not disturb" ghost mode.
- Basic host controls: mute someone, remove someone.

**Explicitly out of v1**

- Accounts, teams, billing, multi space.
- Mobile. Desktop Chrome only. State this in the UI.
- Interactive objects and embeds. This feels core but it is not. It is Phase 6.
- The drag and drop map editor. You asked for it, and you will get it, but it is Phase 6, not Phase 1. For v1 you hand build one good map in Tiled.
- Recording, analytics, calendar integration, games, emotes beyond a simple reaction.

**Why the editor gets deferred:** a map editor is a whole second product with its own UX, save format, undo stack and collision authoring. Building it before the world works is the classic way to spend a month and have nothing to show. One beautiful hand made office beats an editor that produces ugly rooms.

## 4. Architecture

Given zero budget, 8 users, and a non coder, this is the stack. It is deliberately boring and deliberately small.

| Layer | Choice | Why this one |
| --- | --- | --- |
| World rendering | Phaser 3 | Best documented 2D web engine, so the models know it deeply. Tilemaps, collision and sprite animation are built in. |
| App shell and UI | React with Vite and TypeScript | Fast, simple, no Next.js server complexity you do not need. |
| Realtime state | PartyKit on Cloudflare Durable Objects | One room equals one server object. Perfect mental model for one space. Free tier, WebSockets included. |
| Media | Plain WebRTC peer to peer mesh | At 8 users with proximity limiting, you never need an SFU. This deletes the hardest infrastructure problem entirely. |
| STUN and TURN | Cloudflare Realtime TURN | 1000 GB free egress per month, anycast, supports TLS on 443 so it survives corporate firewalls. Card required on file. |
| Map authoring | Tiled, exported to JSON | Industry standard, free, Phaser loads its output natively. |
| Hosting | Cloudflare Pages | Free, instant deploys from git. |
| Persistence | Durable Object SQLite storage | Free tier, no separate database to manage. Add Supabase only if you later need real accounts. |

### The key insight that makes this free

Everyone tells you that you need mediasoup or LiveKit or an SFU. **You do not, and this is the most important technical decision in the document.**

A mesh is bad when everyone talks to everyone, because each person uploads N minus 1 streams. At 8 people that is 7 uploads each, which is genuinely painful on a weak laptop.

But proximity chat means you are never connected to everyone. You are connected to the 2 or 3 people standing near you. Proximity is not just a feature, **it is your scaling strategy.** Your effective mesh size is the size of a conversation, which is almost always under 5.

So: connect peers only when they enter your bubble, tear down when they leave, cap concurrent peer connections at 6, and you get spatial audio for zero rupees of media infrastructure. The moment you need 30 people in one space, you swap in Cloudflare Realtime SFU, which is also free to 1000 GB. That is your upgrade path and it exists, so you are not painting yourself into a corner.

### How data flows

- Every 100 milliseconds, and only if you moved, your client sends `{x, y, direction, moving}` to the PartyKit room.
- The room broadcasts everyone's positions back at a fixed tick.
- Clients interpolate smoothly between the last two known positions of every other avatar, so movement never looks like teleporting even on bad wifi.
- Each client computes proximity locally. Nobody needs a server to decide who is near whom.
- When proximity says "connect to Ankit", the two clients exchange WebRTC offers and ICE candidates through the same PartyKit socket. The socket is your signalling server. You do not build a second one.

## 5. The parts that will actually break

These five are where the project either becomes real or dies. Read them before you write a single prompt, because if you do not know these exist, Claude will happily build the naive version and you will not know why it feels broken.

**Bubble flapping.** Stand exactly on the edge of someone's range and jitter by one pixel. Audio connects, disconnects, connects, disconnects. It is horrible and it is the first thing you will hit. Fix: hysteresis. Connect at 4 tiles, disconnect at 6 tiles. Two different thresholds, always. Plus a 1.5 second grace period before actually tearing down a peer connection, because renegotiating WebRTC is expensive and people walk past each other constantly.

**Echo and the wall of noise.** Eight people in one room with speakers on is a feedback nightmare. Fix: always enable `echoCancellation`, `noiseSuppression` and `autoGainControl` in `getUserMedia` constraints. Default new joiners to muted. Show a clear "you are muted" state that is impossible to miss.

**Volume falloff maths.** Binary on and off feels robotic. Real Gather magic is the fade. Fix: set audio element volume as a curve of distance. Full volume inside 2 tiles, then falling to zero by 6 tiles. Use a smooth curve, not linear. This single detail is 40 percent of why Gather feels good.

**Private zones must override distance.** If you are in the meeting room and someone stands one tile outside the wall, they must not hear you, even though they are close. Fix: zone identity beats distance. If either person is inside a named zone, the only rule is "same zone equals connected". Distance is ignored entirely. Get this wrong and your product is a privacy problem.

**Ghost peers.** Someone closes their laptop lid. The socket does not always fire a clean disconnect. Their avatar stands there forever, frozen, with a dead audio connection. Fix: heartbeat every 5 seconds, server evicts anyone silent for 15 seconds, and the client tears down peers on eviction as well as on disconnect.

## 6. Build plan

Six phases. **Each phase has a definition of done. Do not start the next phase until the current one is genuinely done and committed to git.** This discipline is the entire difference between shipping and drowning.

### Phase 0: Foundation

Set up the repo, Vite plus React plus TypeScript, Phaser installed, Cloudflare Pages deploying automatically from your main branch, PartyKit running locally. Write the project rules file described in section 7.

**Done when:** a blank page with a coloured rectangle is live on a real URL, and pushing to git updates it.

### Phase 1: The world, single player

Build the map in Tiled. Load it in Phaser. One avatar, arrow key movement, collision against walls and furniture, camera follows you, 4 directional walk animation.

No networking at all in this phase. Zero. It is a single player game.

**Done when:** you can walk around a real office map, cannot walk through walls, and the movement feels good rather than sluggish or slippery. Spend real time on the feel here. Everything sits on top of it.

### Phase 2: Multiplayer presence

Add PartyKit. Join a room, broadcast position, render other people's avatars with their names above them, interpolate their movement, handle join and leave cleanly, add the heartbeat and eviction.

**Done when:** you open two browser windows, walk in one, and the avatar moves smoothly in the other with no visible jitter. Then test with an actual teammate on a different network, because [localhost](http://localhost) lies to you.

### Phase 3: Proximity audio

The real project starts here. Microphone permission, peer connections created and destroyed based on distance, hysteresis, grace period, volume falloff curve, mute button, Cloudflare TURN wired in.

**Done when:** two people on different networks, ideally one on office wifi, can walk toward each other and hear the audio fade in naturally with no echo. If this works, the product exists.

### Phase 4: Video, screen share, zones

Video tracks added to existing peer connections, a floating tile strip for whoever is in your bubble, capped at 4. Screen share as a track replacement. Private zones drawn as an object layer in Tiled, with the zone override logic from section 5.

**Done when:** you can walk into the meeting room, close the door conceptually, and confirm that someone standing outside genuinely cannot hear you.

### Phase 5: Product layer

Name and avatar picker, text chat with room and nearby modes, participant list, ghost mode, host controls, the reconnect flow for when someone's wifi drops, and a real onboarding screen that asks for permissions properly instead of the browser bar ambush.

**Done when:** a teammate who has never seen it can join from a link and be talking to someone within 30 seconds, with no explanation from you.

### Phase 6: The editor and objects

Only now. Drag and drop furniture from a palette onto the grid, place private zones, place interactive objects, save the map JSON to Durable Object storage, and have all connected clients hot reload the map. Interactive objects open an iframe panel for Notion pages, Excalidraw, YouTube, whatever.

**Done when:** you can rearrange the office live while people are standing in it.

## 7. How to survive this as a non coder

This is the section that decides whether the project ships. Read it twice.

**Set up guardrails before you write a line of code.**

- Git from commit one. **After every single thing that works, commit.** Your undo button is not Cmd Z, it is `git reset`. This is non negotiable and it is the only thing standing between you and losing three days of work.
- Write an `AGENTS.md` or `CLAUDE.md` in the repo root containing the architecture from section 4, the hard parts from section 5, and the current phase. Claude reads it every session. Update it as decisions change. This is your project's memory, and without it every new chat starts from zero.
- Keep a `NOTES.md` where you write, in plain English, what each file does. Written by you, not the model. If you cannot explain a file in one sentence, you have lost control of it and you should ask Claude to explain it until you can.

**Rules of engagement with the model.**

- One bounded system per session. Never "build the multiplayer." Instead: "in `PresenceManager.ts`, add a heartbeat that sends a ping every 5 seconds and evicts players silent for 15."
- Always tell it what already exists and what not to touch. Models love helpfully refactoring things you did not ask about.
- **Never accept a change you cannot test in the next 60 seconds.** If you cannot see the result, you cannot tell whether it worked, and you will build on top of something broken.
- When something breaks, do not say "it's not working." Open the browser console, copy the actual error, paste it. This is the single highest leverage skill you can pick up here, and it takes ten minutes to learn.
- When you are three failed fixes deep on the same bug, stop. Revert to the last good commit and describe the goal differently. Debugging spirals are where vibe coded projects die.

**Test with two browser windows constantly, side by side.** One normal, one incognito so it gets a separate identity. Keep them open all day. Multiplayer bugs only appear with multiple players, and a bug you find in ten seconds costs nothing while a bug you find in week four costs a rewrite.

**The realistic timeline.** Phases 0 to 2 will feel fast, maybe a week of evenings, and you will feel like a genius. Phase 3 will take as long as everything before it combined, and you will want to quit somewhere in the middle of it. That is normal and expected. WebRTC is genuinely hard and it is hard for professionals too. Knowing the wall is coming is most of getting past it.

## 8. Art direction and assets

- **World:** 32 by 32 pixel tiles. [Kenney.nl](http://Kenney.nl) has CC0 assets you can use for free with no attribution. LimeZu's Modern Interiors pack is the closest thing to Gather's look and costs a small amount, worth it if the look matters to you, which given your background it will.
- **UI:** do not pixelate it. Clean sans type, generous spacing, soft shadows, subtle blur on floating panels. The contrast between crisp modern UI and a pixel world is your entire visual differentiation from Gather. Lean into it hard.
- **Avatars:** 4 directional sprite sheets, 3 frame walk cycles. Start with 6 preset characters. A full avatar builder is a Phase 7 nice to have, not a v1 need.
- **The detail that sells it:** a soft glowing ring under avatars who are in your current conversation bubble. It makes the invisible audio logic visible. This one touch does more for comprehension than any tooltip.

## 9. Cost reality

| Item | Cost at your scale |
| --- | --- |
| Cloudflare Pages hosting | Free |
| PartyKit and Durable Objects | Free tier, roughly 100k requests per day |
| STUN | Free and unlimited |
| TURN, Cloudflare Realtime | Free to 1000 GB per month, then $0.05 per GB. Requires a card on file. |
| Media servers | Zero, because mesh |
| Art assets | Zero to about 1500 rupees |
| Domain, optional | About 1000 rupees per year |

So yes, genuinely free at 8 users. **Your actual cost is your time, and it is not small.** Budget somewhere between 60 and 120 hours if you are learning as you go. Price that honestly against what else those hours could buy you.

One caution on TURN: only relayed traffic counts against the 1000 GB, and most peer connections on normal networks connect directly without touching TURN at all. You will likely use a tiny fraction of it.

## 10. The open source question

Your earlier research got this roughly right but missed the part that matters for you specifically.

Because this is an internal tool and you are not selling it, **the licensing anxiety mostly evaporates.** AGPL only obliges you to share source with people you distribute to or serve over a network. Serving your own team is a grey area that in practice nobody enforces, and Commons Clause restricts selling, which you are not doing.

Which means WorkAdventure, AGPLv3 with Commons Clause, is a completely legitimate option for your stated need. Self host it with Docker, get pixel offices with proximity chat and a map editor today, done.

So the honest fork in the road:

- **If you want the outcome,** self host WorkAdventure or use Gather free. One weekend, or one afternoon.
- **If you want to have built it,** follow this plan. Take architectural ideas from WorkAdventure freely, read their proximity logic, and write your own code.

Those are different projects with different payoffs. Just do not tell yourself you are doing the first when you are actually doing the second, because then you will judge a six week craft project by the standards of an afternoon procurement decision and feel bad about a thing that went fine.

If a product path ever opens up, keep your own repo clean, keep dependencies permissive like MIT, ISC and Apache 2.0, and never copy AGPL code into your codebase. Read it, learn from it, write your own.

## 11. Kill criteria

Set these now while you are still objective, because you will not be objective in week four.

- If Phase 3 proximity audio is not working between two different networks after 25 hours of effort, stop and reassess. That is the signal that the gap between vibe coding and this problem is too wide right now.
- If your team has not used the space twice in the two weeks after Phase 5 ships, it was a craft project all along. That is fine, but call it, and stop pretending it is infrastructure.

## 12. Still to decide

1. Do you want people to see each other's video, or is audio only plus avatars actually the better product? Audio only is dramatically easier, cheaper and less socially exhausting, and some teams prefer it. Worth deciding on purpose rather than by default.
2. Persistent space that is always on, or ephemeral rooms created per session? Persistent is the Gather model and the more interesting one.
3. Is there any existing tool your team already lives in, Slack or Discord or similar, that this needs to sit next to rather than replace?