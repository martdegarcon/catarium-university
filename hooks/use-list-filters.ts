"use client";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
type Filters = Record<string, string | string[] | null>;
function write(changes: Filters) {
  const q = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(changes)) {
    q.delete(k);
    if (Array.isArray(v)) for (const value of v) q.append(k, value);
    else if (v) q.set(k, v);
  }
  window.history.replaceState(null, "", "?" + q.toString());
}
export function useTextFilter(key: string) {
  const value = useSearchParams().get(key) ?? "";
  return [
    value,
    (s: string | null) => write({ [key]: s, page: null }),
  ] as const;
}
export function useMultipleFilter(key: string) {
  const query = useSearchParams();
  const selected = useMemo(() => new Set(query.getAll(key)), [query, key]);
  return [
    selected,
    (s: Set<string>) => write({ [key]: Array.from(s), page: null }),
  ] as const;
}
export function useAgeFilter() {
  const query = useSearchParams();
  const value = useMemo(() => {
    const age = (k: string) => {
      const v = query.get(k);
      return v && /^\d{1,3}$/.test(v) ? Number(v) : null;
    };
    return { min: age("min"), max: age("max") };
  }, [query]);
  function set(next: typeof value | ((prev: typeof value) => typeof value)) {
    const v = typeof next === "function" ? next(value) : next;
    write({ min: v.min?.toString() ?? null, max: v.max?.toString() ?? null });
  }
  return [value, set] as const;
}
export function useListSuffix() {
  const q = useSearchParams(),
    out = new URLSearchParams();
  for (const k of [
    "q",
    "sort",
    "party",
    "gender",
    "min",
    "max",
    "location",
    "job",
    "page",
    "limit",
  ])
    for (const v of q.getAll(k)) out.append(k, v);
  return out.size ? "&" + out.toString() : "";
}
export function usePageNumber(key: string, initial: number) {
  const raw = Number(useSearchParams().get(key));
  const value =
    Number.isSafeInteger(raw) && raw >= initial && raw <= 1000 ? raw : initial;
  return [
    value,
    (n: number | ((prev: number) => number)) =>
      write({ [key]: String(typeof n === "function" ? n(value) : n) }),
  ] as const;
}
