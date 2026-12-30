# Musical Mayhem: game design

This document describes the prototype as it exists in the repository, and separates that from what Mal Duffin has stated about the intended game. GitHub is the source of truth for the current build.

The promo videos on [FaceForGames.com](https://FaceForGames.com) are AI-generated concept art, not recordings of this prototype.

## Concept

**Conduct it. Then play it.**

The player is the conductor of a concert-hall orchestra. They beat time, then take over a player in the pit and mime that instrument for bonus points.

Mal's original brief asked for a conductor game in which the player can take over an instrument and make the matching movements: hold a violin and move the bow, squeeze bagpipes, play the flute, strum, pluck a double bass, or hit drums. He asked that the game be fun, look cool, and use VR as well as hand tracking a lot. He later named it Musical Mayhem, asked for air guitar and "virtually shredding", and asked that the guitar be changed to a banjo.

The Face For Games card copy describes a fuller version: stand centre stage in VR, beat time with both hands, read tempo, dynamics and cues from the player's motion, then reach out and take over any player. Instruments named on the card are violin, bagpipes, flute, banjo, air guitar, double bass, and drum kit. The card also describes hopping between instruments mid-piece for combo multipliers, then snapping back to the podium.

This repository is an early playable prototype of that idea. It is listed on Face For Games as in development.

## Who it is for

Face For Games builds accessible browser games controlled by face, hands, or a single switch. Musical Mayhem is a hand-tracking title, with a thumb pad so it can also be played without a camera.

Mal has not stated a narrower audience, age range, or difficulty target beyond the four tiers in the current programme.

The game is meant to run in a modern browser on desktop, phone, and, where the browser supports it, a WebXR headset. No download or account is required for the current prototype.

## Core loop

As implemented today:

1. Open the programme, try the tutorial, or pick a piece.
2. Optionally allow the camera. Skipping still leaves the thumb pad and pointer playable.
3. Conduct each beat in three steps: swing left to right, return right to left, then a short pause on the left.
4. Match the orange target with the blue "You" marker.
5. When a cue fires, the piece freezes and the camera moves onto a section. The player holds the instrument motion until the solo bar fills.
6. After the last bar, the results screen shows score, stars against par, best score, combo, and solo count.
7. Earning at least one star unlocks the next piece. Progress is stored in the browser.

The intended loop on the site card is broader: continuous two-handed conducting in VR, player-chosen takeovers, hopping between chairs, and returning to the podium before a section falls apart. The prototype simplifies that into a one-hand follow-the-target cycle plus timed solos.

## Controls and accessibility

### What the prototype supports

| Input | Role in the current build |
| --- | --- |
| Camera, MediaPipe Hands | Primary intended input. 21 landmarks per hand, up to two hands. Optional Pose landmarker for shoulders, elbows, and hips. |
| Thumb pad | One-handed phone and tablet play. Works with the camera declined. |
| Mouse or touch on the stage | Pointer drag is treated like a hand position. |
| Keyboard | Keys 1 to 6 start a solo on Violin, Double Bass, Electric Guitar, Drum Kit, Flute, or Bagpipes. C, 0, or Escape return to conducting. Space can act as a cue tap. |
| WebXR | If the browser reports immersive VR support, an Enter VR button starts a session. Controller poses are not yet copied into the game loop, so headset play is incomplete. |

The camera prompt states that tracking stays on the device and is never uploaded. The thumb pad remains available if the player skips the camera.

Hand tracking prefers the right hand, then the left. Conducting uses one tracked hand. A raised hand or a pinch can count as a cue tap. Moving the hand far to the left with the arm raised can request a return to conducting.

### Accessibility notes from the code

- Camera is optional. The game must stay playable on the thumb pad.
- Tutorial tasks can be skipped one at a time.
- Mute is stored with progress.
- Help text describes the three conducting steps, the forty-piece programme, and solos.
- There is no single-switch mode, no voice input, and no reduced-motion setting in the current build.

Mal has not specified extra accessibility requirements for this title beyond the studio's general aim of play without a keyboard or mouse.

## Mechanics, levels, and content

### Conducting

Each beat is split into:

- Stroke, about the first half of the beat: target moves left to right.
- Return: target moves right to left.
- Rest: hold near the left.

Scoring during conducting awards points when the hand is close to the target, with a smaller award for a strong stroke that stays near the swing. Combo rises on those hits. The multiplier is `1 + floor(combo / 8) * 0.25`.

Hand height slightly changes dynamics. Stroke energy slightly changes tempo around the piece's play tempo. The authored musical BPM is scaled by about 0.42 so the three-step cycle stays readable. A metronome click plays on conducting beats.

### Instrument solos

A cue is scheduled across the piece from the featured instruments. When the cue beat arrives, the prototype immediately marks the cue as hit and starts a takeover. The authored cue window is stored on the cue, but the current loop does not wait for the player to answer it.

During a takeover the piece clock pauses. The player must keep a shape-quality score above 0.4. Hold time is the piece's solo length, clamped between 5 and 10 seconds. Completing the hold awards 250 points and a combo bump, then returns to conducting.

The player can also start a solo from the instrument picker or number keys, and can leave a solo early. Pause is blocked while a solo is active.

Instrument motion, as coached in the UI:

| Instrument in the build | Coached motion |
| --- | --- |
| Violin | Draw the bow out, then back |
| Double Bass | Pluck down, lift up |
| Electric Guitar | Diagonal strum down, recover up |
| Drum Kit | Raise, hit down, lift |
| Flute | Cover holes, lift fingers |
| Bagpipes | Squeeze the bag, pump out |

Shape scoring uses hand height, curl, pinch, fist, palm, arm raise, and motion energy. If the camera is off, motion energy alone can fill the solo.

### Programme

There are 40 pieces in `src/lib/game/levels.ts`:

| Tier | Pieces | Boss |
| --- | --- | --- |
| Easy | 1 to 10 | Piece 10, Easy Finale |
| Medium | 11 to 20 | Piece 20, Medium Champ |
| Hard | 21 to 30 | Piece 30, Hard Champ |
| Expert | 31 to 40 | Piece 40, Standing Ovation |

Each piece has a title, tag line, authored BPM, bar count, featured instruments, cue count, solo length, cue window, and par score. Stars: 3 at par, 2 at 70 percent of par, 1 at 40 percent, otherwise 0.

The title screen lets the player jump to any piece in the selected tier. The Play button starts the highest unlocked piece. Unlocking still requires at least one star on the previous piece.

### Tutorial

Seven tasks, one at a time:

1. Find your hand
2. Swing left to right
3. Return right to left
4. Pause on the left
5. Bow the violin
6. Hit the drum kit
7. Finger the flute

Double bass, electric guitar, and bagpipes are not tutorial tasks. After the tutorial, the player can start Easy piece 1 or return to the programme.

### Audio and scoring extras

All sound is generated in the browser with the Web Audio API. There are no recorded samples. Each instrument has a short procedural voice. Orchestra pads play on the beat. Featured sections sometimes play extra hits while the player is conducting.

A miss sting and per-instrument mixer levels exist in the audio module, but the current game loop does not call them. Combo is never broken by a missed beat in the current loop.

## Look and feel

The hall is a dark concert stage drawn with Three.js: circular floor, podium, six seated players, a conductor, a blocky audience, floating note particles, and coloured stage lights. Each difficulty tier changes fog, seat, wood, and light colours: warm for Easy, cool for Medium, red for Hard, violet for Expert.

Characters are procedural humanoids with simple instrument props. The conductor's right arm follows the beat swing, with a light blend toward tracked arms when the camera is on. During a solo, glowing hand markers can appear near the active section.

The interface is a dark overlay: programme card, score, combo, BPM, step labels, motion coach, thumb pad, and a small camera preview with a 21-point skeleton when tracking is on. Blue is the player, orange is the target.

The Face For Games card describes a more spectacular hall that lights up when cues are nailed. The prototype has hall glow, section energy, and a small rainbow finale near the end of a piece. It does not yet match that fuller staging.

## What the prototype implements today

Implemented in this repository:

- Title programme, tutorial, play, pause, results
- One-hand conducting cycle with target matching
- Six instrument solos with hold-to-complete scoring
- 40 pieces, four tiers, boss finales, star ratings, local unlocks
- MediaPipe Hands, optional pose, camera overlay
- Thumb pad, pointer, and keyboard fallbacks
- Procedural orchestra audio and mute
- A WebXR session start when the browser supports immersive VR
- Progress, stars, best scores, mute, and tutorial completion in `localStorage` under `mm-mayhem-v2`

Present in the repository but not used by gameplay:

- Auth, database, and migration scaffolding from the original app template
- A WebRTC multiplayer helper that is not connected to the hall
- A body-debug overlay component that is not mounted
- Cue-window timing, miss audio, and combo breaks that the loop does not currently apply

## Prototype versus intended design

| Topic | Stated intent | Current prototype |
| --- | --- | --- |
| Role | Conductor of an orchestra | Implemented |
| Takeovers | Mime the instrument for bonus points | Implemented as timed solos |
| VR | Brief and site both emphasise VR | Session can start; controller input is not wired into play |
| Hands | Site: beat time with both hands | One tracked hand conducts |
| Banjo | Mal asked to change guitar to banjo; site lists banjo and air guitar | The playable chair is Electric Guitar, with windmill and shred language |
| Air guitar | Mal asked to add air guitar and mention shredding | Electric Guitar uses windmill strokes; there is no separate air-guitar chair |
| Reach out to a player | Site: take over any player, hop mid-piece, snap back | Cues auto-start a solo; picker and keys can also start one |
| Combo multipliers | Site: hop between instruments for combo multipliers | Combo comes from conducting hits and completed solos |
| Dynamics and cues from motion | Site: tempo, dynamics, and cues read from motion | Height and stroke energy nudge dynamics and tempo; cues fire on a schedule |
| Section falling apart | Site: snap back before the section falls apart | No fail state of that kind |
| Camera privacy | Studio rule: tracking stays on device | Camera frames stay in the browser; vision models are fetched from public CDNs |

## Known differences between versions

There is one public source tree: this GitHub repository. The first commit added the conduct-and-play concert game with hand tracking, a tutorial, 40 levels, and mobile, desktop, and WebXR support.

No separate live prototype host was identified for this title. Face For Games card copy and this repository therefore describe two different pictures of the same game: the card is the intended fantasy, and the repository is the current playable build.

The original README in this repository already described one-hand conducting, the six chairs including Electric Guitar, the thumb pad, 40 pieces, and the tutorial. That README matches the code more closely than the site card does.

## Where the game is aiming

Mal has not written a separate end-state document for Musical Mayhem.

What he has stated:

- The player conducts an orchestra and takes over instruments by moving as if playing them.
- The game should be fun, look cool, and use VR and hand tracking a lot.
- The name is Musical Mayhem.
- Air guitar and shredding were requested, then the guitar was changed to a banjo.

What the Face For Games site states for this title:

- VR conducting with both hands, with tempo, dynamics, and cues read from motion.
- Take over violin, bagpipes, flute, banjo, air guitar, double bass, and drums.
- Hop between instruments for combo multipliers, then return to the podium.

What the site states for the studio as a whole:

- These titles are early prototypes and will be developed further over time.
- AI-generated thumbnails will be replaced with real screenshots.
- Multiplayer, co-op or head-to-head, will be added where it fits.

Nothing in those sources sets a ship date, a final instrument list after the banjo change, a scoring model, or a hosting plan.

## Proposed ideas (not confirmed by Mal)

These are observations from the code, not decisions:

- Wire WebXR controller or headset hand poses into the same gesture path as the camera.
- Decide whether conducting should stay one-handed for accessibility, or add a two-handed VR pattern as the card describes.
- Replace Electric Guitar with banjo, or keep both chairs, once Mal confirms the instrument list.
- Make cues wait for the player instead of auto-starting the solo.
- Teach the remaining three instruments in the tutorial.
- Use the unused cue window, miss sting, and combo break if missed cues should matter.
- Add a real fail or "section falls apart" rule if that site line is still wanted.
- Keep the thumb pad and pointer path even if VR becomes the showcase mode.

## Open questions for Mal

1. Should the sixth plucked chair be a banjo, as in the later brief and the site card, or stay Electric Guitar as in this build?
2. Should air guitar remain a separate instrument, given the later banjo change?
3. Is one-hand conducting the intended default, with two-handed VR as a later mode, or should both-hand conducting be the main pattern?
4. How complete should VR be before this title is shown as playable: headset view only, or full controller and hand-tracked conducting?
5. Should takeovers be chosen by reaching toward a player, or should scheduled cues keep auto-starting solos?
6. Should a missed cue or a weak solo break combo or drop the section, as the card's "falls apart" line suggests?
7. Is the 40-piece programme the right length for the next version, or a prototype scaffold?
8. Should progress stay in the browser, or later move to an account or cloud save?
9. Where should the public playable build live, and should it be linked from Face For Games?
10. Should multiplayer be added to this title, and if so co-op, head-to-head, or neither?
11. Are there accessibility requirements beyond camera-optional play, such as a single-switch mode?
12. What licence should this repository carry?
