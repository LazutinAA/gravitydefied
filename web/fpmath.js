// Integer-compatible helpers for the original 16.16 fixed-point engine.
export const FP_ONE = 0x10000;
export const FP_HALF_PI = 0x19220;
export const FP_PI = 0x3243f;

export function fpMul(a, b) {
  return Number((BigInt(a | 0) * BigInt(b | 0)) >> 16n) | 0;
}
export function fpDiv(a, b) {
  if ((b | 0) === 0) throw new RangeError("fixed-point division by zero");
  return Number((BigInt(a | 0) << 32n) / BigInt(b | 0) >> 16n) | 0;
}
export function fpSin(value) {
  const angle = Math.fround((value | 0) / 0xffff);
  return Math.round(Math.sin(angle) * FP_ONE) | 0;
}
export function fpCos(value) {
  return fpSin(FP_HALF_PI - (value | 0));
}
export function fpAtan(value) {
  const ratio = Math.fround((value | 0) / 0xffff);
  return Math.round(Math.atan(ratio) * FP_ONE) | 0;
}
export function fpAtan2(x, y) {
  x |= 0; y |= 0;
  if (Math.abs(y) < 3) return (x <= 0 ? -1 : 1) * FP_HALF_PI;
  const angle = fpAtan(fpDiv(x, y));
  if (x > 0) return y > 0 ? angle : FP_PI + angle;
  return y > 0 ? angle : angle - FP_PI;
}

/** Exact integer approximation used by Physics._doIII(int, int). */
export function fpLength(x, y) {
  x |= 0; y |= 0;
  const ax = (x >= 0 ? x : -x) | 0;
  const ay = (y >= 0 ? y : -y) | 0;
  const hi = ay >= ax ? ay : ax;
  const lo = ay >= ax ? ax : ay;
  const major = Number((64448n * BigInt(hi)) >> 16n) | 0;
  const minor = Number((28224n * BigInt(lo)) >> 16n) | 0;
  return (major + minor) | 0;
}
