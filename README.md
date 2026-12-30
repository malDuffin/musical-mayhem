# Musical Mayhem

**Conduct it. Then play it.**

A concert-hall game for desktop, mobile, and WebXR. You conduct with one hand: swing left to right, return, pause. Then take over a player in the pit: Violin, Double Bass, Electric Guitar, Drum Kit, Flute, or Bagpipes.

Part of [Face For Games](https://FaceForGames.com), a small studio building accessible browser games with novel inputs: face tracking, hand tracking, single switch, and sometimes voice. Tracking runs locally in the browser. Video never leaves the device.

- MediaPipe Hands (21 landmarks) plus optional pose for arms
- Thumb pad for one-handed phone play
- 40 pieces: Easy, Medium, Hard, Expert
- Step-by-step tutorial

## Run

```bash
npm install
npm run dev
```

Opens at [http://localhost:8080](http://localhost:8080). Allow the camera when prompted, or skip and use the thumb pad.

## Build and check

```bash
npm run build
npm run typecheck
npm run lint
```

There is no automated gameplay test suite in this repository. After a change, play the tutorial, one Easy piece, and one later piece, once with the camera and once with the thumb pad only.

## Play

1. Try the tutorial (one task at a time)
2. Pick a piece from the programme
3. Match the orange target with your hand
4. When a cue hits, take that instrument's chair

## Controls

| Input | Action |
| --- | --- |
| Camera (MediaPipe Hands) | Track one or two hands. Optional pose for arms. |
| Thumb pad | One-handed play at the bottom of the screen. Camera not required. |
| Mouse or touch | Drag on the stage to move the hand marker. |
| Keys 1 to 6 | Start a solo: Violin, Double Bass, Electric Guitar, Drum Kit, Flute, Bagpipes. |
| C, 0, or Escape | Return to conducting. |
| Enter VR | Shown when the browser supports immersive WebXR. Headset input is not fully wired yet. |

Camera frames stay in the browser. The vision models themselves are downloaded from public CDNs when tracking starts.

## Documentation

| Document | Purpose |
| --- | --- |
| [AGENTS.md](./AGENTS.md) | Instructions for any AI coding agent |
| [docs/GAME_DESIGN.md](./docs/GAME_DESIGN.md) | Design, current prototype, and open questions |
| [roadmap.md](./roadmap.md) | Done, next, later |

Built with React, Three.js, MediaPipe Tasks Vision, and the Web Audio API.
