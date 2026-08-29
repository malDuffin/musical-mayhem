import type { InstrumentId } from "./types";

export const MAX_LEVELS = 40;

export type LevelTier = "easy" | "medium" | "hard" | "expert";

export type Piece = {
  n: number;
  title: string;
  tag: string;
  /** Musical tempo (feel). Played ~0.42× so the 3-step cycle stays readable. */
  bpm: number;
  bars: number;
  featured: InstrumentId[];
  cues: number;
  soloBeats: number;
  window: number;
  par: number;
  boss?: boolean;
};

export function tierOf(n: number): LevelTier {
  if (n <= 10) return "easy";
  if (n <= 20) return "medium";
  if (n <= 30) return "hard";
  return "expert";
}

export function tierLabel(t: LevelTier) {
  if (t === "easy") return "Easy";
  if (t === "medium") return "Medium";
  if (t === "hard") return "Hard";
  return "Expert";
}

export function startLevelForTier(t: LevelTier) {
  if (t === "easy") return 1;
  if (t === "medium") return 11;
  if (t === "hard") return 21;
  return 31;
}

/** Convert authored musical BPM to the playable (3-step) tempo. */
export function playBpm(piece: Piece) {
  return Math.max(32, Math.round(piece.bpm * 0.42));
}

export function soloHoldSec(piece: Piece) {
  return Math.max(5, Math.min(10, piece.soloBeats));
}

export type HallMood = {
  fog: string;
  hemiSky: string;
  hemiGround: string;
  key: string;
  rim: string;
  fill: string;
  bloom: string;
  seats: string;
  wood: string;
  floor: string;
};

export function tierMood(t: LevelTier): HallMood {
  if (t === "easy") {
    return {
      fog: "#120c08",
      hemiSky: "#ffe6b8",
      hemiGround: "#2a1810",
      key: "#fff1c8",
      rim: "#ffb24a",
      fill: "#7ad4ff",
      bloom: "#ffb24a",
      seats: "#3a1c18",
      wood: "#6a3a22",
      floor: "#1a120e",
    };
  }
  if (t === "medium") {
    return {
      fog: "#0a1018",
      hemiSky: "#c8e4ff",
      hemiGround: "#101820",
      key: "#e8f2ff",
      rim: "#5ce1ff",
      fill: "#b794ff",
      bloom: "#5ce1ff",
      seats: "#1a2438",
      wood: "#3a4a62",
      floor: "#0c1218",
    };
  }
  if (t === "hard") {
    return {
      fog: "#140808",
      hemiSky: "#ffc8a8",
      hemiGround: "#220c0c",
      key: "#ffd0a0",
      rim: "#ff5a6a",
      fill: "#ff9a4a",
      bloom: "#ff5a6a",
      seats: "#3a1214",
      wood: "#5a2420",
      floor: "#140808",
    };
  }
  return {
    fog: "#0c0614",
    hemiSky: "#f0c8ff",
    hemiGround: "#14081c",
    key: "#ffd0f0",
    rim: "#c070ff",
    fill: "#ff7ad9",
    bloom: "#c070ff",
    seats: "#241028",
    wood: "#3a2050",
    floor: "#0c0614",
  };
}

const L = (
  n: number,
  title: string,
  tag: string,
  bpm: number,
  bars: number,
  featured: InstrumentId[],
  cues: number,
  soloBeats: number,
  window: number,
  par: number,
  boss = false,
): Piece => ({ n, title, tag, bpm, bars, featured, cues, soloBeats, window, par, boss });

export const LEVELS: Piece[] = [
  L(1, "First Downbeat", "Just the swing. Follow the baton.", 72, 8, ["violin"], 1, 6, 1.6, 900),
  L(2, "Warm Strings", "A little faster. Same three steps.", 80, 8, ["violin"], 1, 6, 1.5, 1100),
  L(3, "Walking Line", "Double Bass takes a stroll.", 76, 8, ["bass"], 1, 6, 1.5, 1100),
  L(4, "Soft Flute", "Cover, lift, breathe.", 84, 8, ["flute"], 1, 6, 1.45, 1200),
  L(5, "Snare School", "Raise. Hit. Lift.", 88, 8, ["drums"], 2, 6, 1.4, 1400),
  L(6, "Bagpipe Drone", "Squeeze, then pump.", 70, 8, ["bagpipes"], 1, 7, 1.5, 1300),
  L(7, "Amp Warmth", "Big diagonal strums.", 90, 8, ["guitar"], 2, 6, 1.35, 1500),
  L(8, "Two Sections", "Violin, then Double Bass.", 86, 10, ["violin", "bass"], 2, 6, 1.35, 1800),
  L(9, "Cue Night", "Watch for the flash. Then play the solo.", 92, 10, ["flute", "drums"], 3, 6, 1.3, 2000),
  L(10, "Easy Finale", "Boss waltz. Three solos.", 96, 12, ["violin", "bass", "flute"], 3, 8, 1.25, 2800, true),

  L(11, "Allegro Lite", "Quicker stick. Stay with it.", 104, 10, ["violin"], 2, 6, 1.2, 2200),
  L(12, "Pizzicato Walk", "Double Bass, busier line.", 100, 10, ["bass", "violin"], 3, 6, 1.2, 2400),
  L(13, "Windmill Club", "Electric Guitar wants drama.", 108, 10, ["guitar"], 3, 7, 1.15, 2600),
  L(14, "Kit Fills", "Drum Kit around the toms.", 112, 10, ["drums", "bass"], 3, 6, 1.15, 2600),
  L(15, "Reed & Pipe", "Flute then Bagpipes.", 98, 12, ["flute", "bagpipes"], 3, 7, 1.15, 2700),
  L(16, "String Quartet", "Bow in, bow out. Twice.", 110, 12, ["violin", "bass"], 4, 6, 1.1, 3000),
  L(17, "Stage Lights", "Cues come quicker.", 114, 12, ["guitar", "drums"], 4, 6, 1.1, 3200),
  L(18, "Hall Bloom", "Four sections in one piece.", 108, 12, ["violin", "flute", "drums", "bass"], 4, 6, 1.08, 3400),
  L(19, "Tight Window", "The beat is less forgiving.", 118, 12, ["guitar", "violin"], 4, 5, 1.0, 3600),
  L(20, "Medium Champ", "Boss nocturne. Keep the hall lit.", 120, 16, ["violin", "bass", "guitar", "flute"], 5, 8, 1.0, 4800, true),

  L(21, "No Joke", "Hard starts loud.", 126, 12, ["drums", "guitar"], 4, 6, 0.95, 3800),
  L(22, "Fiddle Fire", "Violin never sits down.", 128, 12, ["violin", "bass"], 5, 5, 0.95, 4000),
  L(23, "Pipe March", "Bagpipes over a kit.", 122, 14, ["bagpipes", "drums"], 4, 7, 0.92, 4200),
  L(24, "Shred Hour", "Electric Guitar + Flute.", 132, 12, ["guitar", "flute"], 5, 5, 0.9, 4300),
  L(25, "Full Pit", "Every section gets a look.", 124, 14, ["violin", "bass", "guitar", "drums", "flute"], 5, 6, 0.9, 4600),
  L(26, "Staccato Law", "Short solos. Don't miss the cue.", 136, 14, ["violin", "drums"], 6, 4, 0.85, 4800),
  L(27, "Double Time Feel", "Same pulse, twice the work.", 140, 14, ["bass", "guitar", "drums"], 5, 5, 0.85, 5000),
  L(28, "Reed Storm", "Flute and Bagpipes trade.", 130, 16, ["flute", "bagpipes", "violin"], 6, 6, 0.82, 5200),
  L(29, "Crowd Roar", "The hall wants a show.", 138, 16, ["guitar", "drums", "bass", "violin"], 6, 5, 0.8, 5400),
  L(30, "Hard Champ", "Boss overture. Don't drop the stick.", 144, 18, ["violin", "bass", "guitar", "drums", "flute", "bagpipes"], 7, 7, 0.8, 7200, true),

  L(31, "Lights Out", "Expert. Dark house, hot stick.", 148, 14, ["violin", "drums"], 6, 4, 0.75, 5600),
  L(32, "Glass Jaw", "Tiny windows. Nail them.", 152, 14, ["flute", "guitar"], 6, 4, 0.72, 5800),
  L(33, "Tricolour Run", "Three solos, no rest.", 150, 16, ["violin", "bass", "drums"], 7, 4, 0.72, 6000),
  L(34, "Hot Hands", "Par is tight. Combo or bust.", 156, 14, ["guitar", "bagpipes"], 6, 4, 0.7, 6200),
  L(35, "The Grind", "Long piece. Stay awake.", 146, 20, ["violin", "bass", "flute", "drums"], 8, 5, 0.7, 6800),
  L(36, "Master Stick", "Every return counts.", 160, 16, ["violin", "guitar", "drums"], 7, 4, 0.66, 7000),
  L(37, "Prism Storm", "All six in rotation.", 154, 18, ["violin", "bass", "guitar", "drums", "flute", "bagpipes"], 8, 5, 0.66, 7400),
  L(38, "Final Stretch", "Almost the gala.", 162, 18, ["violin", "flute", "guitar", "drums"], 8, 4, 0.62, 7600),
  L(39, "Almost Legend", "One slip and the stars drop.", 166, 18, ["bass", "bagpipes", "drums", "violin"], 8, 4, 0.6, 7800),
  L(40, "Standing Ovation", "Last boss. Conduct it. Then play it.", 168, 24, ["violin", "bass", "guitar", "drums", "flute", "bagpipes"], 10, 6, 0.58, 10000, true),
];

export function getLevel(n: number): Piece {
  const i = Math.max(1, Math.min(MAX_LEVELS, Math.floor(n) || 1)) - 1;
  return LEVELS[i]!;
}

export function starsFor(score: number, par: number) {
  if (score >= par) return 3;
  if (score >= par * 0.7) return 2;
  if (score >= par * 0.4) return 1;
  return 0;
}

const SAVE_KEY = "mm-mayhem-v2";

export type ProgressSave = {
  unlocked: number;
  best: Record<string, number>;
  stars: Record<string, number>;
  mute: boolean;
  tutorialDone: boolean;
};

export function loadProgress(): ProgressSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { unlocked: 1, best: {}, stars: {}, mute: false, tutorialDone: false };
    const p = JSON.parse(raw) as Partial<ProgressSave>;
    return {
      unlocked: Math.max(1, Number(p.unlocked) || 1),
      best: p.best ?? {},
      stars: p.stars ?? {},
      mute: !!p.mute,
      tutorialDone: !!p.tutorialDone,
    };
  } catch {
    return { unlocked: 1, best: {}, stars: {}, mute: false, tutorialDone: false };
  }
}

export function writeProgress(p: ProgressSave) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(p));
  } catch {
    /* private mode */
  }
}
