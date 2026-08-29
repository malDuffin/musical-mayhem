# Musical Mayhem

**Conduct it. Then play it.**

A concert-hall game for desktop, mobile, and WebXR. You conduct with one hand — swing left to right, return, pause — then take over a player in the pit: Violin, Double Bass, Electric Guitar, Drum Kit, Flute, or Bagpipes.

- MediaPipe Hands (21 landmarks) + optional pose for arms
- Thumb pad for one-handed phone play
- 40 pieces: Easy, Medium, Hard, Expert
- Step-by-step tutorial

## Run

```bash
npm install
npm run dev
```

Opens at [http://localhost:8080](http://localhost:8080). Allow the camera when prompted, or skip and use the thumb pad.

## Play

1. Try the tutorial (one task at a time)
2. Pick a piece from the programme
3. Match the orange target with your hand
4. When a cue hits, take that instrument’s chair

Built with React, Three.js, MediaPipe Tasks Vision, and the Web Audio API.
