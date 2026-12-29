import type { Locale } from "@/app/[lang]/dictionaries";
type Amount = number | null | undefined;
export function formatCurrency(value: Amount, locale: Locale) {
  return value == null
    ? "—"
    : new Intl.NumberFormat(locale).format(value) + " KAT";
}
export function formatCurrencyRange(min: Amount, max: Amount, locale: Locale) {
  if (min != null && max != null)
    return (
      new Intl.NumberFormat(locale).format(min) +
      " – " +
      formatCurrency(max, locale)
    );
  if (min != null) return "≥ " + formatCurrency(min, locale);
  if (max != null) return "≤ " + formatCurrency(max, locale);
  return "—";
}
