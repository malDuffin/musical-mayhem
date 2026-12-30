# AI agent instructions: Musical Mayhem

This file is for any AI coding agent working on Musical Mayhem, including Cursor, Grok, Claude, Codex, and similar tools. GitHub is the source of truth.

## Required reading

Before changing the game, read **[docs/GAME_DESIGN.md](./docs/GAME_DESIGN.md)** in full. It covers the concept, the current prototype, differences from the stated design, and open questions for Mal Duffin, the owner.

Also read **[roadmap.md](./roadmap.md)** so finished work, candidate next steps, and unconfirmed ideas stay distinct.

## Project purpose

Musical Mayhem is an early Face For Games prototype. The player conducts a virtual orchestra, then takes over instruments by moving as if playing them.

Face For Games ([https://FaceForGames.com](https://FaceForGames.com)) makes accessible browser games with novel inputs: face tracking, hand tracking, single switch, and sometimes voice. Tracking runs locally in the browser. Video never leaves the device.

The current build is a concert-hall rhythm game for desktop, mobile, and a partial WebXR path. It must remain:

1. Playable in the browser, with no account required.
2. Private: camera frames stay on the device.
3. Playable without a camera, using the thumb pad, pointer, or keyboard.
4. Easy to host on ordinary static or Node hosting. Lovable hosting and Lovable Cloud storage are a possible later step and are not set up now.

Do not treat unconfirmed ideas in the design doc as Mal's plan. If a change would settle an open question, leave the question open unless Mal has answered it.

## Setup and verification

```bash
npm install
npm run dev          # local server, port 8080
npm run build        # production build; must succeed
npm run typecheck    # TypeScript check
npm run lint
```

There is no automated gameplay test suite. After a change:

1. Confirm `npm run build` and `npm run typecheck` succeed.
2. Play the tutorial with the camera, then with the thumb pad only.
3. Play at least one Easy piece and one later piece.
4. Confirm the camera prompt can be skipped and the game remains playable.
5. If WebXR work is in scope, check that Enter VR still appears only when immersive VR is supported.

Do not change game behaviour in a documentation-only task.

## Architecture map

The playable game lives under `src/components/game/` and `src/lib/game/`. The home route is `src/routes/index.tsx`, which renders `MusicalMayhem`.

```
src/components/game/
  MusicalMayhem.tsx       Root shell: input routing, phases, camera, XR request
  TitleScreen.tsx         Programme, tutorial entry, camera and VR buttons
  TutorialCoach.tsx       One-task tutorial overlay
  Hud.tsx                 Score, combo, mute, pause, help, programme
  ResultsScreen.tsx       Stars, par, best score, next piece
  MotionCue.tsx           Target and You motion coach
  ConductGuide.tsx        Currently returns null; MotionCue owns the coach
  TakeoverHud.tsx         Solo hold progress
  InstrumentPicker.tsx    Manual chair switching
  OneHandPad.tsx          Thumb-pad fallback
  WebcamHandOverlay.tsx   Camera preview and hand skeleton
  BodyPrompt.tsx          Camera permission prompt
  BodyDebug.tsx           Unused debug overlay; not mounted
  scene/GameCanvas.tsx    Three.js canvas, camera rig, XR session start
  scene/OrchestraHall.tsx Stage, audience, conductor, six players
  scene/RealisticCharacter.tsx  Procedural humanoid and instrument props

src/lib/game/
  types.ts        Shared types, instrument list, stage positions
  state.ts        Zustand store and local progress
  engine.ts       Beat clock, conducting score, cue and solo loop
  tutorial.ts     Tutorial tasks and scoring
  levels.ts       Forty-piece catalogue, tiers, stars, localStorage
  shapes.ts       Conduct cycle and instrument shape scores
  motionCues.ts   Per-chair motion recipes
  audio.ts        Procedural Web Audio orchestra
  body.ts         MediaPipe Hands and optional Pose
  poseMap.ts      Pose to character arm mapping
```

Template leftovers that gameplay does not use: `src/lib/auth/`, `src/lib/db.ts`, `migrations/`, and `src/lib/multiplayer/`. Do not wire sign-in or a database into this game unless Mal asks for saved accounts or online features.

### Data flow

1. Thumb pad, camera, pointer, keyboard, or the incomplete XR path produce a `GestureInput` in `engine.ts`.
2. Input priority in the play loop is: active thumb pad, then camera, then XR, then pointer.
3. `tickEngine` or `tickTutorial` updates the Zustand store.
4. React overlays and the Three.js scene read that store.
5. `audio.ts` plays procedural tones on beats, solos, and score events.

### Extending content

- Add a piece by appending to `LEVELS` in `levels.ts`. Keep `MAX_LEVELS` in sync if the count changes.
- Add a chair by updating `InstrumentId`, `INSTRUMENTS`, and `SECTION_WORLD` in `types.ts`, then the motion cue, shape score, audio voice, tutorial if needed, and the 3D seat.
- Add a tutorial task by appending to `TUTORIAL_TASKS` in `tutorial.ts`.

## Key conventions

1. Game state lives in `useGameStore` in `src/lib/game/state.ts`.
2. Audio is procedural. Do not assume sample files exist.
3. Camera space is selfie-mirrored: x right, y up, roughly -1 to 1.
4. Hand position for play is the fingertip centroid, `hand.center`, not the wrist.
5. One conducting beat is stroke, return, then rest. See `conductCycle()` in `shapes.ts`.
6. Play tempo is the authored BPM scaled by about 0.42 in `playBpm()`.
7. Progress is stored in `localStorage` under `mm-mayhem-v2`.
8. TypeScript is strict. Keep `npm run typecheck` clean.
9. Use plain British English in player-facing copy.

## Accessibility and privacy

- Camera and microphone data stay on the device. This game uses the camera only. Do not upload frames, landmarks, or recordings.
- Keep fallback inputs. The thumb pad, pointer, and keyboard must still be able to finish a piece if the camera is declined or unavailable.
- Do not make camera permission a hard gate.
- Keep large, clear targets and readable coaching text.
- Mute must remain available and persisted.

MediaPipe model files are fetched from public CDNs when tracking starts. That download is not a video upload, but the game still needs a network connection the first time those models load.

## Documentation rule

After a meaningful gameplay, content, or control change:

1. Update `docs/GAME_DESIGN.md` so current-state claims still match the code.
2. Update `roadmap.md`.
3. Update this file if the architecture or conventions change.
4. Keep `README.md` accurate for run, build, controls, and doc links.

Separate Mal's stated intent from suggestions. Put unconfirmed ideas under a heading such as "Proposed ideas (not confirmed by Mal)".

## Open questions

See "Open questions for Mal" in `docs/GAME_DESIGN.md`. Do not treat those questions as settled.
