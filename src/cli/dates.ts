/** Format A: `YYYY-MM-DD HH:mm` or `YYYY-MM-DDTHH:mm` with optional `:ss`. */
const FORMAT_A_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;

/** Format B: `DD/MM/YYYY HH:mm` (day first, always). */
const FORMAT_B_REGEX = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;

/**
 * Checks whether a Gregorian year is a leap year.
 *
 * @param year - Four-digit calendar year.
 * @returns `true` if `year` has 29 days in February, otherwise `false`.
 */
function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns the number of calendar days in a given month and year.
 *
 * @param year - Four-digit calendar year.
 * @param month - Month number from `1` (January) to `12` (December).
 * @returns Number of days (`28`, `29`, `30`, or `31`).
 */
function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

/**
 * Validates extracted date/time string components against real calendar rules
 * (preventing JS `Date` rollover such as 31 November -> 1 December) and formats
 * the result as `YYYY-MM-DDTHH:mm` with seconds dropped.
 *
 * @param yearStr - Four-digit year string.
 * @param monthStr - Two-digit month string (`01`–`12`).
 * @param dayStr - Two-digit day string (`01`–`31`, bounded by month/year).
 * @param hourStr - Two-digit 24-hour string (`00`–`23`).
 * @param minuteStr - Two-digit minute string (`00`–`59`).
 * @param secondStr - Optional two-digit second string (`00`–`59`).
 * @returns Normalised timestamp `YYYY-MM-DDTHH:mm`, or `null` if any part is out of range.
 */
function validateAndFormat(
  yearStr: string,
  monthStr: string,
  dayStr: string,
  hourStr: string,
  minuteStr: string,
  secondStr?: string,
): string | null {
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const hour = Number(hourStr);
  const minute = Number(minuteStr);

  if (month < 1 || month > 12) {
    return null;
  }

  if (day < 1 || day > daysInMonth(year, month)) {
    return null;
  }

  if (hour < 0 || hour > 23) {
    return null;
  }

  if (minute < 0 || minute > 59) {
    return null;
  }

  if (secondStr !== undefined) {
    const seconds = Number(secondStr);
    if (seconds < 0 || seconds > 59) {
      return null;
    }
  }

  return `${yearStr}-${monthStr}-${dayStr}T${hourStr}:${minuteStr}`;
}

/**
 * Parses and validates a Cairo-local order timestamp in Format A or Format B.
 *
 * - **Format A:** `YYYY-MM-DD HH:mm` or `YYYY-MM-DDTHH:mm` (optional `:ss`)
 * - **Format B:** `DD/MM/YYYY HH:mm` (day first, no seconds)
 *
 * Rejects impossible calendar dates and times (e.g., `2026-02-29`, `31/11/2026`,
 * hour `25`, minute `75`, second `65`) instead of rolling them over.
 *
 * @param rawDate - Raw timestamp value from an order CSV row.
 * @returns Normalised `YYYY-MM-DDTHH:mm` string (seconds dropped), or `null` if invalid.
 */
export function parseDate(rawDate: string): string | null {
  const trimmed = rawDate.trim();

  const matchA = trimmed.match(FORMAT_A_REGEX);
  if (matchA) {
    const [, yearStr, monthStr, dayStr, hourStr, minuteStr, secondStr] = matchA;
    return validateAndFormat(
      yearStr,
      monthStr,
      dayStr,
      hourStr,
      minuteStr,
      secondStr,
    );
  }

  const matchB = trimmed.match(FORMAT_B_REGEX);
  if (matchB) {
    const [, dayStr, monthStr, yearStr, hourStr, minuteStr] = matchB;
    return validateAndFormat(yearStr, monthStr, dayStr, hourStr, minuteStr);
  }

  return null;
}