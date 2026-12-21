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
  const index = next.findIndex(x => x.time > time);
  if (index < 0) next.push({ name: normalizePlayerName(name), time });
  else next.splice(index, 0, { name: normalizePlayerName(name), time });
  return next.slice(0,3);
}

export function formatCentiseconds(value) {
  const n = Math.max(0, Math.floor(value || 0));
  const seconds = Math.floor(n / 100);
  return String(Math.floor(seconds / 60)).padStart(2,"0") + ":" +
    String(seconds % 60).padStart(2,"0") + "." + String(n % 100).padStart(2,"0");
}

export function migrateLegacyRecords(legacy = {}) {
  const migrated = {};
  for (const [oldKey, seconds] of Object.entries(legacy || {})) {
    const parts = oldKey.split(":");
    if (parts.length < 4 || !Number.isFinite(seconds)) continue;
    const league = parts.pop();
    const trackKey = parts.join(":");
    (migrated[trackKey] ??= {})[league] = [{
      name: DEFAULT_PLAYER_NAME,
      time: Math.max(1, Math.min(MAX_TIME_CENTISECONDS, Math.round(seconds * 100)))
    }];
  }
  return migrated;
}
