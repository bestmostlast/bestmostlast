// Fenerbahçe 3-2 Samsunspor — Trendyol Süper Lig 2025/26, Week 25, Kadıköy.
// Goal minutes/scorers are the real reported match events. Per-minute attacking
// momentum is a modeled/illustrative curve anchored to those events — no public
// source publishes a proprietary minute-by-minute momentum feed for this match,
// so the intensity values are approximations of the run of play, not measured data.

export const MATCH = {
  competition: "Trendyol Süper Lig 2025/26 · Week 25",
  home: "Fenerbahçe",
  away: "Samsunspor",
  venue: "Şükrü Saracoğlu, Kadıköy",
  scoreHome: 3,
  scoreAway: 2,
};

export const EVENTS = [
  { minute: 11, team: "away", type: "goal", player: "Marius Mouandilmadji", note: "Samsunspor strike first, 0-1" },
  { minute: 15, team: "home", type: "goal", player: "Matteo Guendouzi", note: "Fenerbahçe level it, 1-1" },
  { minute: 23, team: "away", type: "goal", player: "Marius Mouandilmadji", note: "Samsunspor retake the lead, 1-2" },
  { minute: 89, team: "home", type: "goal", player: "Dorgeles Nene", note: "Fenerbahçe equalize late, 2-2" },
  { minute: 95, team: "home", type: "goal", player: "Sidiki Cherif", note: "90+5' winner, 3-2 final" },
];

const LAST_MINUTE = 95; // regulation + 5' second-half stoppage time

// Smooth deterministic pseudo-noise so the curve doesn't look hand-drawn.
function noise(minute, seed) {
  const x = Math.sin(minute * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5; // -0.5..0.5
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Base narrative curve, +1 = all Fenerbahçe pressure, -1 = all Samsunspor pressure.
function baseMomentum(minute) {
  if (minute <= 10) return -0.15 + noise(minute, 1) * 0.4; // Samsunspor shading the early running
  if (minute <= 14) return -0.55; // build to the opener
  if (minute <= 18) return 0.35; // FB response after equalizing
  if (minute <= 22) return -0.1 + noise(minute, 2) * 0.3;
  if (minute <= 26) return -0.6; // build to Samsunspor's 2nd
  if (minute <= 45) return -0.2 + noise(minute, 3) * 0.35; // Samsunspor manage a 1-2 lead to half-time
  if (minute <= 65) return 0.25 + noise(minute, 4) * 0.3; // FB start leaning on the game after the break
  if (minute <= 80) return 0.45 + noise(minute, 5) * 0.25; // sustained FB pressure, still searching a goal
  if (minute <= 88) return 0.65; // urgency rising before the equalizer
  if (minute <= 90) return 0.8; // the equalizer arrives at 89'
  return 0.9; // stoppage-time chaos, FB chase the winner
}

// Short spike/decay around each goal so the plotted event reads as a peak.
function eventBump(minute) {
  let bump = 0;
  for (const e of EVENTS) {
    const dist = minute - e.minute;
    if (dist < -2 || dist > 3) continue;
    const sign = e.team === "home" ? 1 : -1;
    const shape = dist <= 0 ? Math.exp(-((dist + 1) ** 2) / 2) : Math.exp(-dist * dist);
    bump += sign * shape * 0.5;
  }
  return bump;
}

export function buildMomentum() {
  const rows = [];
  for (let minute = 1; minute <= LAST_MINUTE; minute++) {
    const value = clamp(baseMomentum(minute) + eventBump(minute), -1, 1);
    const event = EVENTS.find((e) => e.minute === minute) || null;
    rows.push({ minute, value: Number(value.toFixed(2)), event });
  }
  return rows;
}

// --- On-pitch spatial distribution -----------------------------------------
// Illustrative "where the ball spent time" blobs, not tracked player positions
// (no such feed is publicly available for this match). Pitch x runs 0 (Fenerbahçe's
// own goal) to 100 (Samsunspor's own goal) — Fenerbahçe attack toward x=100,
// Samsunspor attack toward x=0. Both teams' activity clusters on the same side
// of the pitch at a given minute (whoever is pinned back defends deep there too),
// driven by that minute's momentum value, with a per-blob deterministic
// wobble so playback reads as organic rather than mechanical.
const CHANNELS = [16, 38, 62, 84]; // vertical (pitch-width) lanes, 0-100

export function pitchFrame(minute, value) {
  const goal = EVENTS.find((e) => e.minute === minute && e.type === "goal");
  const pull = goal ? (goal.team === "home" ? 1 : -1) : null;

  const home = CHANNELS.map((y, i) => {
    const wob = noise(minute * 3 + i, 11 + i) * 14;
    const centerX = goal ? (pull === 1 ? 90 : 12) : clamp(56 + value * 34, 8, 92);
    return { x: clamp(centerX + wob, 4, 96), y: clamp(y + noise(minute, 21 + i) * 8, 6, 94) };
  });

  const away = CHANNELS.map((y, i) => {
    const wob = noise(minute * 3 + i, 31 + i) * 14;
    const centerX = goal ? (pull === 1 ? 94 : 8) : clamp(44 + value * 34, 8, 92);
    return { x: clamp(centerX + wob, 4, 96), y: clamp(y + noise(minute, 41 + i) * 8, 6, 94) };
  });

  return { home, away, intensity: goal ? 1 : clamp(0.45 + Math.abs(value) * 0.55, 0.35, 1) };
}
