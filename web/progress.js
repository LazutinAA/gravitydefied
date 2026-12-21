export function createProgress(raw = {}) {
  const tracks = Array.isArray(raw.unlockedTracks) ? raw.unlockedTracks : [];
  return {
    unlockedGroups: Math.max(0, Math.min(2, Number(raw.unlockedGroups ?? 0) || 0)),
    unlockedLeagues: Math.max(0, Math.min(3, Number(raw.unlockedLeagues ?? 0) || 0)),
    unlockedTracks: [0, 1, 2].map(i => Math.max(0, Math.min(30, Number(tracks[i] ?? (i === 0 ? 1 : 0)) || 0)))
  };
}

export const isGroupUnlocked = (progress, group) => group <= progress.unlockedGroups;
export const isLeagueUnlocked = (progress, league) => league <= progress.unlockedLeagues;
export const isTrackUnlocked = (progress, group, track) =>
  track < (progress.unlockedTracks[group] || 0);

export function completeOriginalTrack(progress, group, track, trackCount) {
  const next = {
    unlockedGroups: progress.unlockedGroups,
    unlockedLeagues: progress.unlockedLeagues,
    unlockedTracks: [...progress.unlockedTracks]
  };
  next.unlockedTracks[group] = Math.max(next.unlockedTracks[group] || 0, Math.min(trackCount, track + 2));
  if (track === trackCount - 1) {
    next.unlockedGroups = Math.max(next.unlockedGroups, Math.min(2, group + 1));
    next.unlockedLeagues = Math.max(next.unlockedLeagues, Math.min(3, group + 1));
    if (group + 1 < 3) next.unlockedTracks[group + 1] = Math.max(next.unlockedTracks[group + 1] || 0, 1);
  }
  const nextTarget = track + 1 < trackCount
    ? { group, track: track + 1 }
    : group + 1 < 3 && group + 1 <= next.unlockedGroups
      ? { group: group + 1, track: 0 }
      : null;
  return { progress: next, nextTarget };
}
