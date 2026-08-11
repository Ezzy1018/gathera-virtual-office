# Phase 0 — Foundation

**Goal of this phase:** an empty React app, deployed on a real public URL, with a working realtime server, all committed to git.

**You build zero features here.** That is intentional. Getting deployment working on day one means you are never more than one push away from showing someone the thing. Teams that leave deployment for later always regret it.

**Effort:** 3 to 5 hours.

## P0.1 Create the project

**Goal:** a running Vite React TypeScript app on [localhost](http://localhost).

**This one you do by hand, not with a model.** Open Terminal and run these one at a time:

```bash
cd ~/Documents
npm create vite@latest gather-clone -- --template react-ts
cd gather-clone
npm install
npm install phaser zustand partysocket
npm install -D partykit
npm run dev
```

Open the URL it prints, usually `http://localhost:5173`. You should see the default Vite page.

**Acceptance test:** the Vite starter page loads in Chrome with no console errors.

**Commit:** `chore: scaffold vite react ts project`

## P0.2 Create the folder skeleton and shared files

**Goal:** every folder from the repo structure exists, and `config.ts` and `types.ts` are in place.

**Files:** `src/shared/config.ts`, `src/shared/types.ts`, plus empty folders `src/game/`, `src/net/`, `src/media/`, `src/state/`, `src/ui/`, `party/`, `public/assets/tilesets/`, `public/assets/maps/`, `public/assets/characters/`

**Instructions:** create the two shared files with the exact contents given in sections 3 and 4 of the spec hub page. Copy them character for character. Do not improve, reorder, or add to them. Create the empty folders with a `.gitkeep` file inside each so git tracks them.

**Acceptance test:** `npx tsc --noEmit` runs with zero errors.

**Commit:** `chore: add folder skeleton and shared config and types`

## P0.3 Write [AGENTS.md](http://AGENTS.md) and [NOTES.md](http://NOTES.md)

**Goal:** the model has persistent memory of the project rules.

**Files:** `AGENTS.md`, `NOTES.md`

**Instructions:** paste the `AGENTS.md` contents from section 6 of the spec hub page. Create `NOTES.md` with a single heading, `# What each file does`, and nothing else yet. You will fill it in as you go, in your own words.

**Acceptance test:** both files exist in the repo root.

**Commit:** `docs: add agents and notes files`

## P0.4 Put it on GitHub

**Goal:** code is backed up and connected to a remote.

**By hand:**

1. Go to [github.com](http://github.com) and create a new **private** repository called `gather-clone`. Do not add a README, gitignore, or licence, you already have files.
2. In Terminal, inside your project folder, run the commands GitHub shows you on the empty repo page. They will look like this:

```bash
git init
git add -A
git commit -m "chore: initial commit"
git branch -M main
git remote add origin https://github.com/YOURNAME/gather-clone.git
git push -u origin main
```

**Acceptance test:** refresh the GitHub page and see your files listed.

## P0.5 Deploy to Cloudflare Pages

**Goal:** a public URL that updates automatically every time you push.

**By hand, in the Cloudflare dashboard:**

1. Go to **Workers and Pages**, then **Create**, then the **Pages** tab, then **Connect to Git**.
2. Authorise GitHub and select your `gather-clone` repo.
3. Set the build settings exactly:
    - Framework preset: `Vite`
    - Build command: `npm run build`
    - Build output directory: `dist`
4. Click **Save and Deploy**. Wait two minutes.

**Acceptance test:** the URL Cloudflare gives you, something like `gather-clone.pages.dev`, shows the Vite starter page. Then change some visible text in `src/App.tsx`, commit, push, and confirm the live URL updates within a few minutes.

**Commit:** `chore: verify cloudflare pages deployment`

## P0.6 Scaffold the PartyKit server

**Goal:** a realtime server running locally that echoes messages back.

**Files:** `party/server.ts`, `partykit.json`, `package.json`

**Instructions:**

- Create `partykit.json` in the repo root with the room entry point pointing at `party/server.ts` and a project name of `gather-clone`.
- In `party/server.ts`, write a PartyKit server class that implements `onConnect` and `onMessage`. On connect, log the connection id to the server console. On message, send the same string back to the sender prefixed with `echo:` .
- Add two npm scripts to `package.json`: `"party": "partykit dev"` and `"party:deploy": "partykit deploy"`.
- Do not implement any game logic. This ticket is a plumbing check only.

**Acceptance test:** run `npm run party` in a second Terminal tab. It should start on `http://localhost:1999`. In the Chrome console on your app page, run:

```jsx
const ws = new WebSocket("ws://localhost:1999/parties/main/test")
ws.onmessage = (e) => console.log(e.data)
ws.onopen = () => ws.send("hello")
```

You should see `echo: hello` printed.

**Commit:** `feat: add partykit server scaffold with echo`

## P0.7 Deploy the PartyKit server

**Goal:** the realtime server has a public URL too.

**Instructions:**

- Run `npx partykit login` and complete the browser login with your Cloudflare account.
- Run `npm run party:deploy`. Note the URL it prints, something like `gather-clone.YOURNAME.partykit.dev`.
- Create a `.env` file with `VITE_PARTYKIT_HOST=gather-clone.YOURNAME.partykit.dev` and a `.env.local` for local dev with `VITE_PARTYKIT_HOST=localhost:1999`.
- Add `.env.local` to `.gitignore`. Add the production variable to Cloudflare Pages under **Settings, Environment variables** so the deployed site can read it.

**Acceptance test:** repeat the P0.6 console test but pointing at the deployed `wss://` URL instead of [localhost](http://localhost). You should still see the echo.

**Commit:** `chore: deploy partykit and wire environment variables`

## Phase 0 done checklist

- [ ]  `npm run dev` starts the app locally
- [ ]  `npm run party` starts the realtime server locally
- [ ]  The Cloudflare Pages URL loads and auto updates on push
- [ ]  The PartyKit URL echoes messages
- [ ]  `AGENTS.md`, `NOTES.md`, `config.ts`, `types.ts` all exist and match the spec
- [ ]  Everything is pushed to GitHub

<aside>
✅

When every box is ticked, update the "Current phase" line in [AGENTS.md](http://AGENTS.md) to Phase 1 and move on.

</aside>