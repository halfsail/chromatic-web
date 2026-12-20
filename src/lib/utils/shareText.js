import { formatDay, formatDuration } from "./days.js";

const GAME_URL = "https://feyder.co/projects/chromatic";

// The result a player shares, e.g.
//   Chromatic · Dec 19
//   ⭐⭐⭐⭐
//   18 moves · 1:27
//   https://feyder.co/projects/chromatic
// Leave out `day` for random levels, which don't give away their date, and
// `result` for Relax Mode, which has no stats.
export function shareText({ day, result }) {
  const lines = [`Chromatic · ${day ? formatDay(day, { month: "short", day: "numeric" }) : "Random Level"}`];
  if (result) {
    const { stars, moves, elapsedMs } = result;
    lines.push("⭐".repeat(stars), `${moves} ${moves === 1 ? "move" : "moves"} · ${formatDuration(elapsedMs)}`);
  }
  return [...lines, GAME_URL].join("\n");
}
