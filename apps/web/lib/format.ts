// Pure formatting helpers shared by server and client components.

const IST_OFFSET_MS = 5.5 * 3_600_000;

/**
 * Calendar fields of an instant in India (IST, no DST). Server (UTC) and browser (IST) must read the same day
 * and month, or hydration fails near a month boundary.
 */
function istFields(d: Date) {
  const shifted = new Date(d.getTime() + IST_OFFSET_MS);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth(), day: shifted.getUTCDate() };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function ordinal(n: number): string {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
}

/** Indian academic years start in July: Oct 2026 is in the 2026-27 year. */
export function academicYearStart(now: Date = new Date()): number {
  const { year, month } = istFields(now);
  return month >= 6 ? year : year - 1;
}

export function yearOfStudy(joinYear: number, now: Date = new Date()): number {
  return academicYearStart(now) - joinYear + 1;
}

/**
 * The semester a student is probably in: two per year of study, odd from July to December and even from
 * January to June. Null for alumni and for batches that have not started. Lateral-entry students (who join in
 * the second year) are not told apart by the college list, so they show as the regular intake would.
 */
export function currentSemester(joinYear: number, opts: { alumni?: boolean; now?: Date; programYears?: number } = {}): number | null {
  const now = opts.now ?? new Date();
  const year = yearOfStudy(joinYear, now);
  if (opts.alumni || year < 1 || year > (opts.programYears ?? 4)) return null;
  return 2 * (year - 1) + (istFields(now).month >= 6 ? 1 : 2);
}

/** "Batch '23 · 3rd yr", or "Alumni '21" once someone has graduated. */
export function batchLabel(joinYear: number, opts: { alumni?: boolean; now?: Date; programYears?: number } = {}): string {
  const short = String(joinYear).slice(-2);
  const year = yearOfStudy(joinYear, opts.now);
  if (opts.alumni || year > (opts.programYears ?? 4)) return `Alumni '${short}`;
  if (year < 1) return `Batch '${short}`;
  return `Batch '${short} · ${ordinal(year)} yr`;
}

/** Midnight in India (IST, no DST) for the given instant, so server (UTC) and browser agree on "today". */
export function startOfDayIST(now: Date = new Date()): Date {
  return new Date(Math.floor((now.getTime() + IST_OFFSET_MS) / 86_400_000) * 86_400_000 - IST_OFFSET_MS);
}

export function timeAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const seconds = Math.round((now.getTime() - then.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return formatDate(iso);
}

export function formatDate(iso: string): string {
  const { year, month, day } = istFields(new Date(iso));
  return `${day} ${MONTHS[month]} ${year}`;
}

export function monthYear(iso: string): string {
  const { year, month } = istFields(new Date(iso));
  return `${MONTHS[month]} ${year}`;
}

/** "2026-ODD" -> "Jul–Dec 2026" */
export function semesterLabel(key: string): string {
  const [year, half] = key.split('-');
  return half === 'ODD' ? `Jul–Dec ${year}` : `Jan–Jun ${year}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')).toUpperCase();
}

/** Stable hue per id so avatars keep their colour everywhere. */
export function avatarHue(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return hash % 360;
}

export function pluralize(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
