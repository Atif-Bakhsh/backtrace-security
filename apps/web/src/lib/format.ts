import type { Copy } from '@/i18n/copy';
import type { Locale } from '@/i18n/routing';

const MONTHS: Record<Locale, readonly string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ar: [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'مايو',
    'يونيو',
    'يوليو',
    'أغسطس',
    'سبتمبر',
    'أكتوبر',
    'نوفمبر',
    'ديسمبر',
  ],
};

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const YEAR = 365.25 * DAY;
const MONTH = YEAR / 12;

type DateInput = string | number;
type CountKey =
  | `count.${'repository' | 'lockfile' | 'version' | 'openFinding'}`
  | `duration.${'minute' | 'hour' | 'day' | 'month' | 'year'}`;

const pad = (value: number) => String(value).padStart(2, '0');

export const monthName = (month: number, locale: Locale): string => MONTHS[locale][month] ?? '';

// Intl output differs between ICU versions ("Sep" or "Sept"), which would break hydration.
export function formatDate(input: DateInput, locale: Locale): string {
  const date = new Date(input);
  return `${date.getUTCDate()} ${monthName(date.getUTCMonth(), locale)} ${date.getUTCFullYear()}`;
}

export function formatTime(input: DateInput): string {
  const date = new Date(input);
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

export function formatDateTime(input: DateInput, locale: Locale): string {
  const comma = locale === 'ar' ? '،' : ',';
  return `${formatDate(input, locale)}${comma} ${formatTime(input)} UTC`;
}

/** Western digits in both languages, as versions and times next to them use them too. */
export const formatNumber = (value: number): string => value.toLocaleString('en-US');

/** Arabic has six plural forms, so a counted noun is always a message of its own. */
export function formatCount(count: number, key: CountKey, { t }: Copy): string {
  return t(`common.${key}`, { count, n: formatNumber(count) });
}

export function joinWords(words: string[], locale: Locale): string {
  if (words.length < 2) return words.join('');
  if (locale === 'ar') return words.join(' و');
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}

function twoUnits(
  seconds: number,
  [large, small]: [number, number],
  [largeKey, smallKey]: [CountKey, CountKey],
  copy: Copy,
): string {
  const perLarge = Math.round(large / small);
  const total = Math.floor(seconds / small);
  const remainder = total % perLarge;
  const first = formatCount(Math.floor(total / perLarge), largeKey, copy);
  if (remainder === 0) return first;
  return copy.t('common.duration.pair', {
    large: first,
    small: formatCount(remainder, smallKey, copy),
  });
}

export function formatDuration(seconds: number, copy: Copy): string {
  if (seconds < MINUTE) return copy.t('common.duration.underMinute');
  if (seconds < HOUR) return formatCount(Math.floor(seconds / MINUTE), 'duration.minute', copy);
  if (seconds < DAY) {
    return twoUnits(seconds, [HOUR, MINUTE], ['duration.hour', 'duration.minute'], copy);
  }
  if (seconds < 14 * DAY) {
    return twoUnits(seconds, [DAY, HOUR], ['duration.day', 'duration.hour'], copy);
  }
  if (seconds < 2 * MONTH) return formatCount(Math.floor(seconds / DAY), 'duration.day', copy);
  if (seconds < YEAR) return formatCount(Math.floor(seconds / MONTH), 'duration.month', copy);
  return twoUnits(seconds, [YEAR, MONTH], ['duration.year', 'duration.month'], copy);
}
