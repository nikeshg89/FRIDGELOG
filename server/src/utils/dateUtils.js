/**
 * Single documented timezone strategy for FRIDGELOG:
 * All expiry boundary calculations normalize dates to calendar days (YYYY-MM-DD)
 * in the configured APP_TIMEZONE (default: Asia/Kolkata).
 * Stored expiry/purchase dates are saved at UTC midnight (00:00:00.000Z) representing
 * that exact calendar date, ensuring deterministic day comparisons across hosts.
 */
import { env } from '../config/env.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getTodayDateString(timeZone = env.appTimezone, now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now); // YYYY-MM-DD
}

export function toDateString(value, timeZone = env.appTimezone) {
  if (!value) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})T/);
    if (isoMatch) {
      return isoMatch[1];
    }
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  // Date objects stored in MongoDB at UTC midnight should preserve their UTC calendar date
  if (
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  ) {
    return date.toISOString().slice(0, 10);
  }

  return getTodayDateString(timeZone, date);
}

export function parseCalendarDateToUTC(value, timeZone = env.appTimezone) {
  const dateStr = toDateString(value, timeZone);
  if (!dateStr) return null;
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (Number.isNaN(utcDate.getTime())) return null;
  return utcDate;
}

export function diffCalendarDays(targetDate, referenceDate = new Date(), timeZone = env.appTimezone) {
  const targetStr = toDateString(targetDate, timeZone);
  const refStr = toDateString(referenceDate, timeZone);
  if (!targetStr || !refStr) return null;

  const targetUTC = parseCalendarDateToUTC(targetStr);
  const refUTC = parseCalendarDateToUTC(refStr);
  return Math.round((targetUTC.getTime() - refUTC.getTime()) / MS_PER_DAY);
}

export function getMonthKey(date = new Date(), timeZone = env.appTimezone) {
  const str = toDateString(date, timeZone);
  return str ? str.slice(0, 7) : null;
}

export function addDaysToDateString(dateStr, days) {
  const utc = parseCalendarDateToUTC(dateStr);
  if (!utc) return null;
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}
