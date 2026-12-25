// Africa/Nairobi is fixed UTC+3 year-round (no daylight saving time).
const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000;

const SHORT_MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

const pad2 = (n: number) => String(n).padStart(2, "0");

const parseValidDate = (iso: string | null | undefined): Date | null => {
  if (!iso || typeof iso !== "string") return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Convert an ISO timestamp to a `datetime-local` input value ("YYYY-MM-DDTHH:mm")
 * in Africa/Nairobi (UTC+3). Returns "" for empty or invalid input.
 */
export function isoToNairobiInput(iso: string | null | undefined): string {
  const date = parseValidDate(iso);
  if (!date) return "";
  const nairobi = new Date(date.getTime() + NAIROBI_OFFSET_MS);
  const year = String(nairobi.getUTCFullYear()).padStart(4, "0");
  const month = pad2(nairobi.getUTCMonth() + 1);
  const day = pad2(nairobi.getUTCDate());
  const hours = pad2(nairobi.getUTCHours());
  const minutes = pad2(nairobi.getUTCMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * Parse a `datetime-local` value ("YYYY-MM-DDTHH:mm" or "YYYY-MM-DDTHH:mm:ss")
 * interpreted in Africa/Nairobi (UTC+3) and return a UTC ISO string, or null
 * for empty or invalid input.
 */
export function nairobiInputToIso(value: string | null | undefined): string | null {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] ? Number(match[6]) : 0;

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  const wallUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const check = new Date(wallUtcMs);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    check.getUTCHours() !== hour ||
    check.getUTCMinutes() !== minute ||
    check.getUTCSeconds() !== second
  ) {
    return null;
  }

  return new Date(wallUtcMs - NAIROBI_OFFSET_MS).toISOString();
}

/**
 * Format an ISO timestamp into `{ day, month, year }` in Africa/Nairobi (UTC+3),
 * with `month` as an upper-case 3-letter abbreviation.
 */
export function formatEventDate(iso: string): {
  day: string;
  month: string;
  year: string;
} {
  const date = parseValidDate(iso);
  if (!date) return { day: "", month: "", year: "" };
  const nairobi = new Date(date.getTime() + NAIROBI_OFFSET_MS);
  return {
    day: String(nairobi.getUTCDate()),
    month: SHORT_MONTHS[nairobi.getUTCMonth()],
    year: String(nairobi.getUTCFullYear()),
  };
}

/**
 * Format an ISO timestamp into 24-hour "HH:mm" in Africa/Nairobi (UTC+3).
 */
export function formatEventTime(iso: string): string {
  const date = parseValidDate(iso);
  if (!date) return "";
  const nairobi = new Date(date.getTime() + NAIROBI_OFFSET_MS);
  return `${pad2(nairobi.getUTCHours())}:${pad2(nairobi.getUTCMinutes())}`;
}
