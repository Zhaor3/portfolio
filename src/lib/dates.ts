/**
 * Month arithmetic for the experience / education time axis.
 * A month is written 'YYYY-MM' and treated as a whole unit: a role that
 * ran Jul–Aug 2026 covers two months.
 */

export type YearMonth = string;

/** Months since year 0. `'2026-07'` → 24318. */
export function monthIndex(ym: YearMonth): number {
  const [year, month] = ym.split('-').map(Number);
  return year * 12 + (month - 1);
}

export function fromDate(date: Date): YearMonth {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** Inclusive length in months: Jul 2026 – Aug 2026 is 2. */
export function monthsBetween(start: YearMonth, end: YearMonth): number {
  return monthIndex(end) - monthIndex(start) + 1;
}

/** "2 mo", "1 yr 4 mo", "3 yr 9 mo". */
export function formatDuration(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `${rest} mo`;
  if (rest === 0) return `${years} yr`;
  return `${years} yr ${rest} mo`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `'2026-11'` → "Nov 2026". */
export function formatMonth(ym: YearMonth): string {
  const [year, month] = ym.split('-').map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

/**
 * A linear scale over a span of months. `start` is the left edge of the
 * first month and `end` the right edge of the last one.
 */
export function timeScale(start: YearMonth, end: YearMonth) {
  const d0 = monthIndex(start);
  const d1 = monthIndex(end) + 1;
  const span = d1 - d0;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));

  return {
    start,
    end,
    months: span,
    /** Fraction (0–1) of the left edge of a month. */
    at: (ym: YearMonth) => clamp((monthIndex(ym) - d0) / span),
    /** Left offset and width, as fractions, of a bar covering start..end inclusive. */
    bar: (from: YearMonth, to: YearMonth) => {
      const left = clamp((monthIndex(from) - d0) / span);
      const right = clamp((monthIndex(to) + 1 - d0) / span);
      return { left, width: Math.max(0, right - left) };
    },
    /** Every January inside the span, for year gridlines. */
    years: () => {
      const out: { year: number; at: number }[] = [];
      const firstYear = Math.ceil(d0 / 12);
      for (let y = firstYear; y * 12 < d1; y++) {
        out.push({ year: y, at: (y * 12 - d0) / span });
      }
      return out;
    },
  };
}
