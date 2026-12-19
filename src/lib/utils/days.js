// Helpers for local "YYYY-MM-DD" day keys. Keys are parsed as UTC so adding
// days never trips over a daylight saving change.
const DAY_MS = 86_400_000;

export const puzzleDate = (puzzleId) => puzzleId.slice(0, 10);

export const addDays = (key, n) => new Date(Date.parse(key) + n * DAY_MS).toISOString().slice(0, 10);

const isWeekend = (key) => [0, 6].includes(new Date(key).getUTCDay());

// Every day from `first` to `last`, both included.
export function dayRange(first, last) {
  const days = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

export function formatDay(key, options) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(new Date(key));
}

// Time until the next local midnight, to the nearest hour, or in minutes for the
// last hour: "5 hr", "12 min".
export function timeToNextDay(now = Date.now()) {
  const d = new Date(now);
  const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  const minutes = Math.max(1, Math.ceil((midnight - now) / 60_000));
  return minutes >= 60 ? `${Math.round(minutes / 60)} hr` : `${minutes} min`;
}

// Play time, e.g. 87000 → "1:27", 3723000 → "1:02:03".
export function formatDuration(ms) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

// Two wins belong to the same streak when every day between them was a
// Saturday or Sunday: missing a weekend day doesn't break a streak.
function connects(from, to) {
  for (let day = addDays(from, 1); day < to; day = addDays(day, 1)) {
    if (!isWeekend(day)) return false;
  }
  return true;
}

// `days`: dates whose puzzle was won, on the day or later. The current streak survives until a
// weekday goes by unplayed; `today` itself isn't missed yet.
export function streaks(days, today) {
  let run = 0;
  let max = 0;
  let prev = null;
  for (const day of [...new Set(days)].sort()) {
    run = prev && connects(prev, day) ? run + 1 : 1;
    max = Math.max(max, run);
    prev = day;
  }
  return { current: prev && connects(prev, today) ? run : 0, max };
}
