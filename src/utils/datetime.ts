import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns';

export type Clock = '12h' | '24h';

let clockPreference: Clock = '12h';
let timezoneLabel = 'Asia/Karachi';

export function configureDateTime(clock: Clock, timezone: string): void {
  clockPreference = clock;
  timezoneLabel = timezone;
}

export function getTimezoneLabel(): string {
  return timezoneLabel;
}

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = typeof value === 'string' ? parseISO(value) : value;
  return isValid(date) ? date : null;
}

export function formatDate(value: string | Date | null | undefined): string {
  const date = toDate(value);
  return date ? format(date, 'dd MMM yyyy') : '—';
}

export function formatTime(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';
  return format(date, clockPreference === '12h' ? 'hh:mm a' : 'HH:mm');
}

export function formatDateTime(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';
  return `${format(date, 'dd MMM yyyy')}, ${formatTime(date)}`;
}

export function formatRelative(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';
  return `${formatDistanceToNowStrict(date)} ago`;
}

export function toInputDate(value: string | Date | null | undefined): string {
  const date = toDate(value);
  return date ? format(date, 'yyyy-MM-dd') : '';
}

export function todayInput(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function daysAgoInput(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return format(d, 'yyyy-MM-dd');
}

export function isWithinRange(value: string, from: string, to: string): boolean {
  const date = toDate(value);
  if (!date) return false;
  const day = format(date, 'yyyy-MM-dd');
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}