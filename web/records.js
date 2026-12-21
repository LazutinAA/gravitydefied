export const DEFAULT_PLAYER_NAME = "AAA";
export const MAX_TIME_CENTISECONDS = 0xffff28;

export function normalizePlayerName(value) {
  const name = String(value ?? "").trim().toUpperCase();
  return name.length === 3 ? name : name.length > 3 ? name.slice(0, 3) : DEFAULT_PLAYER_NAME;
}

export function insertHighScore(entries, name, centiseconds) {
  const time = Math.max(1, Math.min(MAX_TIME_CENTISECONDS, Math.floor(Number(centiseconds) || 0)));
  const next = Array.isArray(entries) ? entries
    .filter(x => x && Number.isFinite(x.time) && x.time > 0 && typeof x.name === "string")
    .map(x => ({ name: normalizePlayerName(x.name), time: Math.min(MAX_TIME_CENTISECONDS, Math.floor(x.time)) })) : [];
  if (next.some(x => x.time === time)) return next.sort((a,b) => a.time-b.time).slice(0,3);
  next.push({ name: normalizePlayerName(name), time });
  next.sort((a,b) => a.time-b.time);
  return next.slice(0,3);
}

export function formatCentiseconds(value) {
  const n = Math.max(0, Math.floor(value || 0));
  const seconds = Math.floor(n / 100);
  return String(Math.floor(seconds / 60)).padStart(2,"0") + ":" +
    String(seconds % 60).padStart(2,"0") + "." + String(n % 100).padStart(2,"0");
}
