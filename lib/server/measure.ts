// Only the final display value is rounded. Keep fractions exact across formulas.
export type Fraction = { n: bigint; d: bigint };
const zero = BigInt(0),
  one = BigInt(1),
  ten = BigInt(10);
const abs = (n: bigint) => (n < zero ? -n : n);
function simplified(n: bigint, d: bigint) {
  if (d === zero) throw RangeError("Zero denominator");
  let a = abs(n),
    b = abs(d);
  while (b !== zero) [a, b] = [b, a % b];
  const gcd = d < zero ? -a : a;
  return { n: n / gcd, d: d / gcd };
}
export function decimal(value: string | number): Fraction {
  const m = /^(-?)(\d+)(?:[.,](\d+))?(?:e([+-]?\d+))?$/i.exec(String(value));
  if (!m || !Number.isFinite(Number(String(value).replace(",", "."))))
    throw RangeError("Invalid decimal");
  const shift = (m[3]?.length ?? 0) - Number(m[4] ?? 0);
  if (Math.abs(shift) > 350) throw RangeError("Invalid scale");
  const n = BigInt(m[1] + m[2] + (m[3] ?? ""));
  return shift < 0
    ? { n: n * ten ** BigInt(-shift), d: one }
    : simplified(n, ten ** BigInt(shift));
}
export function add(a: Fraction, b: Fraction) {
  return simplified(a.n * b.d + b.n * a.d, a.d * b.d);
}
export function difference(a: Fraction, b: Fraction) {
  return add(a, { n: -b.n, d: b.d });
}
export function divide(a: Fraction, b: Fraction) {
  return b.n === zero ? null : simplified(a.n * b.d, a.d * b.n);
}
export function total(values: Fraction[]) {
  return values.reduce(add, { n: zero, d: one });
}
export function rounded(value: Fraction, percent = false) {
  const scaled = abs(value.n) * BigInt(percent ? 10000 : 100);
  const cents =
    scaled / value.d + ((scaled % value.d) * BigInt(2) >= value.d ? one : zero);
  return Number(value.n < zero ? -cents : cents) / 100;
}
export function format(value: number | string, lang = "ru") {
  if (typeof value === "string") return value;
  return new Intl.NumberFormat(lang, { maximumFractionDigits: 2 })
    .format(value === 0 ? 0 : value)
    .replace(/^-/, "−");
}
export function ranking(sums: Map<string, Fraction>) {
  const ordered = [...sums].sort(([a, x], [b, y]) => {
    const delta = difference(y, x).n;
    return delta < zero ? -1 : delta > zero ? 1 : a.localeCompare(b);
  });
  const places = new Map<string, number>();
  let rank = 0;
  ordered.forEach(([id, n], i) => {
    if (i === 0 || difference(n, ordered[i - 1][1]).n !== zero) rank = i + 1;
    places.set(id, rank);
  });
  return places;
}
export function leaders(sums: Map<string, Fraction>) {
  return [...ranking(sums)]
    .filter(([, place]) => place === 1)
    .map(([id]) => id);
}
export function serial(n: bigint) {
  return Number.isSafeInteger(Number(n)) ? Number(n) : n.toString();
}
