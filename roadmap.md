# Musical Mayhem roadmap

This file tracks the prototype. There was no earlier roadmap in the repository, so the items below come from the current code, Mal's stated brief, and the Face For Games card. Suggestions that Mal has not confirmed are listed separately.

GitHub is the source of truth. Update this file when work lands or the plan changes.

## Done

These items are in the current repository:

- Concert-hall prototype: conduct, then take over a player in the pit
- One-hand conducting cycle: swing left to right, return, pause
- Six playable chairs: Violin, Double Bass, Electric Guitar, Drum Kit, Flute, Bagpipes
- 40 pieces across Easy, Medium, Hard, and Expert, with a boss finale in each tier
- Star ratings against par, local best scores, and unlocks stored in the browser
- Step-by-step tutorial for conducting plus violin, drums, and flute
- MediaPipe Hands tracking, optional pose, and an on-device camera overlay
- Thumb pad, pointer, and keyboard fallbacks when the camera is declined
- Procedural Web Audio orchestra, mute, pause, and results screen
- WebXR session start when the browser supports immersive VR
- Public GitHub source for the prototype

## Next

Mal has not confirmed a next-sprint list. The items below are the clearest gaps between his stated intent and the current build. Treat them as candidates until he confirms priority.

- Confirm the instrument list: banjo and air guitar on the site and in the brief, Electric Guitar in the build
- Make VR more than a session start, so headset play can actually conduct and take over chairs
- Decide whether conducting stays one-handed, or grows toward the site's two-handed VR pattern
- Close the gap between "reach out and take over any player" and the current auto-start solo on each cue

## Later

Stated at studio level, not as a Musical Mayhem schedule:

- Develop the prototype further over time
- Replace AI-generated site art with real screenshots of this build
- Add multiplayer, co-op or head-to-head, where it fits

Not set up now:

- Lovable hosting or Lovable Cloud storage. Keep the app easy to host elsewhere.

## Proposed ideas (not confirmed by Mal)

- Add tutorial tasks for double bass, guitar or banjo, and bagpipes
- Use the unused cue window so a late or missed cue can fail
- Break combo on a missed beat or a weak solo
- Add a fail state if the player stays off the podium too long
- Keep the thumb pad as a first-class input even after VR is finished
- Add a public play link from Face For Games once a host is chosen
