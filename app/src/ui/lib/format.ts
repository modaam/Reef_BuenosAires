/**
 * Number, unit, money and time formatting. Never returns NaN / undefined: missing values render as an en dash.
 * Thousands are grouped with a narrow no-break space; units follow a no-break space.
 */
export const DASH = '–';
export const NB = '\u00A0'; // no-break space between a number and its unit
const THIN = '\u202F'; // narrow no-break space between thousands
const MINUS = '−';

const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Plain number with `dp` decimals, grouped thousands, typographic minus. */
export function num(v: number | null | undefined, dp = 0): string {
  if (!ok(v)) return DASH;
  let s = Math.abs(v).toFixed(dp);
  const zero = Number(s) === 0;
  const [int, frac] = s.split('.');
  const grouped = int.length >= 4 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, THIN) : int;
  s = grouped + (frac !== undefined ? '.' + frac : '');
  return (v < 0 && !zero ? MINUS : '') + s;
}

/** Number followed by its unit: "23.4 °C". */
export function u(v: number | null | undefined, dp: number, unit: string): string {
  const n = num(v, dp);
  return n === DASH ? DASH : `${n}${NB}${unit}`;
}

/** Fraction 0…1 as percent: "84 %". */
export function pct(frac: number | null | undefined, dp = 0): string {
  if (!ok(frac)) return DASH;
  return `${num(frac * 100, dp)}${NB}%`;
}

/** Signed percent deviation of measured vs reference: "+12 %", "−3 %", "0 %". */
export function dev(measured: number | null | undefined, ref: number | null | undefined, dp = 0): string {
  if (!ok(measured) || !ok(ref) || Math.abs(ref) < 1e-9) return DASH;
  const d = ((measured - ref) / Math.abs(ref)) * 100;
  const r = Number(d.toFixed(dp));
  if (r === 0) return `0${NB}%`;
  return `${r > 0 ? '+' : MINUS}${num(Math.abs(d), dp)}${NB}%`;
}

export function devFrac(measured: number | null | undefined, ref: number | null | undefined): number {
  if (!ok(measured) || !ok(ref) || Math.abs(ref) < 1e-9) return 0;
  return (measured - ref) / Math.abs(ref);
}

const SYMBOL: Record<string, string> = { EUR: '€', USD: '$' };

/** Money in plant currency: "€12 400", "€1.84". */
export function money(v: number | null | undefined, currency = 'EUR', dp?: number): string {
  if (!ok(v)) return DASH;
  const d = dp ?? (Math.abs(v) < 10 ? 2 : 0);
  const sym = SYMBOL[currency] ?? currency + NB;
  return `${v < 0 ? MINUS : ''}${sym}${num(Math.abs(v), d)}`;
}

/** Compact money for big figures: "€95 000" stays, "€1.2 M" for millions. */
export function moneyCompact(v: number | null | undefined, currency = 'EUR'): string {
  if (!ok(v)) return DASH;
  if (Math.abs(v) >= 1e6) return `${SYMBOL[currency] ?? ''}${num(v / 1e6, 2)}${NB}M`;
  return money(v, currency, 0);
}

/* ── Time ─────────────────────────────────────────────────────────────────── */

/** The plant clock starts on a fixed Monday morning; sim hours count from there. */
const START_MS = Date.UTC(2026, 11, 7, 6, 0, 0);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = (n: number) => String(n).padStart(2, '0');

export function simDate(simHours: number): Date {
  return new Date(START_MS + (ok(simHours) ? simHours : 0) * 3600e3);
}

export function clockParts(simHours: number): { day: string; date: string; time: string; hm: string } {
  const d = simDate(simHours);
  return {
    day: DAYS[d.getUTCDay()],
    date: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
    time: `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`,
    hm: `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`,
  };
}

/** "Tue 14:20" (day shown only when it is not the same day as `nowHours`). */
export function stamp(simHours: number, nowHours?: number): string {
  if (!ok(simHours)) return DASH;
  const a = clockParts(simHours);
  if (nowHours !== undefined && ok(nowHours)) {
    const sameDay = simDate(simHours).toISOString().slice(0, 10) === simDate(nowHours).toISOString().slice(0, 10);
    if (sameDay) return a.hm;
  }
  return `${a.day} ${a.hm}`;
}

/** Elapsed sim time: "04:12:30", "3 d 04:12". */
export function elapsed(simHours: number): string {
  if (!ok(simHours) || simHours < 0) return DASH;
  const totalS = Math.floor(simHours * 3600);
  const d = Math.floor(totalS / 86400);
  const h = Math.floor((totalS % 86400) / 3600);
  const m = Math.floor((totalS % 3600) / 60);
  const s = totalS % 60;
  if (d > 0) return `${d}${NB}d ${p2(h)}:${p2(m)}`;
  return `${p2(h)}:${p2(m)}:${p2(s)}`;
}

/** Duration in hours as words: "45 min", "4 h 30 min", "3.5 days". */
export function duration(hours: number | null | undefined): string {
  if (!ok(hours) || hours < 0) return DASH;
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}${NB}min`;
  if (hours < 48) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (m === 60) return `${h + 1}${NB}h`;
    return m ? `${h}${NB}h ${m}${NB}min` : `${h}${NB}h`;
  }
  return `${num(hours / 24, hours < 240 ? 1 : 0)}${NB}days`;
}

export function minutes(min: number | null | undefined): string {
  if (!ok(min)) return DASH;
  return duration(min / 60);
}

/** Relative sim time for chart axes: "−3 d", "−6 h", "now", "+2 wk". */
export function relTime(dh: number, spanHours: number): string {
  if (!ok(dh)) return DASH;
  if (Math.abs(dh) < spanHours * 0.02) return 'now';
  const sign = dh > 0 ? '+' : MINUS;
  const a = Math.abs(dh);
  if (spanHours <= 3) return `${sign}${num(a * 60, 0)}${NB}min`;
  if (spanHours <= 72) return `${sign}${num(a, a < 10 ? 1 : 0).replace(/\.0$/, '')}${NB}h`;
  if (spanHours <= 24 * 60) return `${sign}${num(a / 24, a / 24 < 10 ? 1 : 0).replace(/\.0$/, '')}${NB}d`;
  return `${sign}${num(a / 168, 0)}${NB}wk`;
}

/**
 * Remaining-life window in plain words, as a technician would say it:
 * "in 6–10 hours", "in 4–7 days", "in 2–3 weeks", "in 3–5 months".
 */
export function failureWindow(rul: { low: number; high: number } | null | undefined): string | null {
  if (!rul || !ok(rul.low) || !ok(rul.high)) return null;
  const lo = Math.max(0, Math.min(rul.low, rul.high));
  const hi = Math.max(rul.low, rul.high, 0.01);
  const span = (l: number, h: number, unit: string, unitOne: string) => {
    let a = Math.floor(l);
    let b = Math.ceil(h);
    if (b <= a) b = a + 1;
    if (a < 1) return `within ${b} ${b === 1 ? unitOne : unit}`;
    return `in ${a}–${b} ${unit}`;
  };
  if (hi <= 1) return 'within the hour';
  if (hi <= 48) return span(lo, hi, 'hours', 'hour');
  if (hi <= 24 * 21) return span(lo / 24, hi / 24, 'days', 'day');
  if (hi <= 24 * 7 * 13) return span(lo / 168, hi / 168, 'weeks', 'week');
  if (hi <= 24 * 365 * 2) return span(lo / 730, hi / 730, 'months', 'month');
  return 'in more than 2 years';
}

/** Lowercase first letter helper for sentence building. */
export const lcFirst = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export function countWord(n: number): string {
  return WORDS[n] ?? String(n);
}
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
