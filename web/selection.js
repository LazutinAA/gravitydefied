export function normalizeSelection(raw = {}, progress) {
  const group = Math.max(0, Math.min(progress.unlockedGroups, Number.isInteger(+raw.group) ? +raw.group : 0));
  const maxTrack = Math.max(0, (progress.unlockedTracks[group] || 1) - 1);
  const track = Math.max(0, Math.min(maxTrack, Number.isInteger(+raw.track) ? +raw.track : 0));
  const league = Math.max(0, Math.min(progress.unlockedLeagues, Number.isInteger(+raw.league) ? +raw.league : 0));
  return { group, track, league };
}
