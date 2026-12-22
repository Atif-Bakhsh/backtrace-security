const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const YEAR = 365.25 * DAY;
const MONTH = YEAR / 12;

type DateInput = string | number;

const pad = (value: number) => String(value).padStart(2, '0');

export const monthName = (month: number): string => MONTHS[month] ?? '';

// Intl output differs between ICU versions ("Sep" or "Sept"), which would break hydration.
export function formatDate(input: DateInput): string {
  const date = new Date(input);
  return `${date.getUTCDate()} ${monthName(date.getUTCMonth())} ${date.getUTCFullYear()}`;
}

export function formatTime(input: DateInput): string {
  const date = new Date(input);
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

export function formatDateTime(input: DateInput): string {
  return `${formatDate(input)}, ${formatTime(input)} UTC`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count.toLocaleString('en-US')} ${count === 1 ? singular : plural}`;
}

export function joinWords(words: string[]): string {
  if (words.length < 2) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}

function twoUnits(seconds: number, large: number, small: number, names: [string, string]): string {
  const perLarge = Math.round(large / small);
  const total = Math.floor(seconds / small);
  const remainder = total % perLarge;
  const first = pluralize(Math.floor(total / perLarge), names[0]);
  return remainder === 0 ? first : `${first} ${pluralize(remainder, names[1])}`;
}

export function formatDuration(seconds: number): string {
  if (seconds < MINUTE) return 'under a minute';
  if (seconds < HOUR) return pluralize(Math.floor(seconds / MINUTE), 'minute');
  if (seconds < DAY) return twoUnits(seconds, HOUR, MINUTE, ['hour', 'minute']);
  if (seconds < 14 * DAY) return twoUnits(seconds, DAY, HOUR, ['day', 'hour']);
  if (seconds < 2 * MONTH) return pluralize(Math.floor(seconds / DAY), 'day');
  if (seconds < YEAR) return pluralize(Math.floor(seconds / MONTH), 'month');
  return twoUnits(seconds, YEAR, MONTH, ['year', 'month']);
}
