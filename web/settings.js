export const DEFAULT_SETTINGS = Object.freeze({
  perspective: true,
  shadows: true,
  driverSprite: true,
  bikeSprite: true,
  lookAhead: true,
  vibrate: true
});

export function normalizeSettings(raw = {}) {
  return {
    perspective: raw.perspective !== false,
    shadows: raw.shadows !== false,
    driverSprite: raw.driverSprite !== false,
    bikeSprite: raw.bikeSprite !== false,
    lookAhead: raw.lookAhead !== false,
    vibrate: raw.vibrate !== false
  };
}
