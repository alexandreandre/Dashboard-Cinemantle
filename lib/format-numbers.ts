/** Affichage compact type 1,2k — adapté aux KPI (tabular-nums côté CSS). */
export function formatCompactNumber(value: number, locale = "fr-FR"): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(locale, {
    notation: value >= 10_000 || value <= -10_000 ? "compact" : "standard",
    maximumFractionDigits: value >= 100 ? 0 : 1,
  }).format(value);
}

export function formatPercent(value: number, fractionDigits = 1): string {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(fractionDigits)} %`;
}
