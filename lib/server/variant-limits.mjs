// Integer limits are always relative to the original, before scenario effects.
export function allowance(base) {
  if (!Number.isSafeInteger(base) || base < 0) throw RangeError("Invalid base");
  return Math.floor(base / 20);
}
export function withinLimit(base, value) {
  return (
    Number.isSafeInteger(value) && Math.abs(value - base) <= allowance(base)
  );
}
export function bounded(base, value) {
  if (!withinLimit(base, value)) throw RangeError("Invalid course variation");
  return value;
}
