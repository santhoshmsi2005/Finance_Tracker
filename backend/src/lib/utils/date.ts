const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_REGEX = /^(\d{4})-(\d{2})$/;

export function isValidCalendarDate(value: string): boolean {
  const match = DATE_REGEX.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseCalendarDate(value: string): Date {
  if (!isValidCalendarDate(value)) {
    throw new Error(`Invalid calendar date: ${value}`);
  }
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatCalendarDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isValidMonth(value: string): boolean {
  const match = MONTH_REGEX.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

export function getCurrentMonthUTC(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export interface MonthBounds {
  month: string;
  year: number;
  monthIndex: number; // 1..12
  start: Date;
  endExclusive: Date;
  previousMonth: string;
  previousStart: Date;
  previousEndExclusive: Date;
  daysInMonth: number;
}

export function getMonthBounds(month: string): MonthBounds {
  if (!isValidMonth(month)) {
    throw new Error(`Invalid month format: ${month}`);
  }
  const [yearStr, monthStr] = month.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr);

  const start = new Date(Date.UTC(year, monthIndex - 1, 1));
  const endExclusive = new Date(Date.UTC(year, monthIndex, 1));
  const previousStart = new Date(Date.UTC(year, monthIndex - 2, 1));
  const previousEndExclusive = start;

  const prevYear = previousStart.getUTCFullYear();
  const prevMonthNum = String(previousStart.getUTCMonth() + 1).padStart(2, "0");
  const previousMonth = `${prevYear}-${prevMonthNum}`;

  const daysInMonth = Math.round(
    (endExclusive.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)
  );

  return {
    month,
    year,
    monthIndex,
    start,
    endExclusive,
    previousMonth,
    previousStart,
    previousEndExclusive,
    daysInMonth,
  };
}

export function getRecentMonths(endMonth: string, count = 12): string[] {
  if (!isValidMonth(endMonth)) {
    throw new Error(`Invalid month format: ${endMonth}`);
  }
  const [yearStr, monthStr] = endMonth.split("-");
  const endYear = Number(yearStr);
  const endMonthIndex = Number(monthStr);

  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(endYear, endMonthIndex - 1 - i, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    months.push(`${y}-${m}`);
  }
  return months;
}

export function getMonthShortLabel(month: string): string {
  const [yearStr, monthStr] = month.split("-");
  const date = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, 1));
  return date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase();
}
