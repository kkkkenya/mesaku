import { describe, it, expect } from "vitest";
import {
  isoToNairobiInput,
  nairobiInputToIso,
  formatEventDate,
  formatEventTime,
} from "./eventTime";

describe("eventTime (Africa/Nairobi UTC+3)", () => {
  it("round-trips Nairobi datetime-local input to UTC ISO and back", () => {
    const input = "2026-05-20T14:00";
    const iso = nairobiInputToIso(input);

    expect(iso).toBe("2026-05-20T11:00:00.000Z");
    expect(isoToNairobiInput(iso)).toBe(input);
    expect(formatEventTime(iso!)).toBe("14:00");
    expect(formatEventDate(iso!)).toEqual({
      day: "20",
      month: "MAY",
      year: "2026",
    });
  });

  it("handles empty and invalid inputs safely", () => {
    expect(nairobiInputToIso("")).toBeNull();
    expect(nairobiInputToIso("   ")).toBeNull();
    expect(nairobiInputToIso(null)).toBeNull();
    expect(nairobiInputToIso(undefined)).toBeNull();
    expect(nairobiInputToIso("not-a-date")).toBeNull();
    expect(nairobiInputToIso("2026-02-30T14:00")).toBeNull();
    expect(nairobiInputToIso("2026-13-01T10:00")).toBeNull();
    expect(nairobiInputToIso("2026-05-20T25:00")).toBeNull();

    expect(isoToNairobiInput("")).toBe("");
    expect(isoToNairobiInput(null)).toBe("");
    expect(isoToNairobiInput(undefined)).toBe("");
    expect(isoToNairobiInput("invalid")).toBe("");
    expect(formatEventTime("invalid")).toBe("");
    expect(formatEventDate("invalid")).toEqual({ day: "", month: "", year: "" });
  });

  it("handles midnight crossings between UTC and Africa/Nairobi", () => {
    // 01:30 in Nairobi on May 21 is 22:30 UTC on May 20
    const lateUtcIso = nairobiInputToIso("2026-05-21T01:30");
    expect(lateUtcIso).toBe("2026-05-20T22:30:00.000Z");
    expect(isoToNairobiInput(lateUtcIso)).toBe("2026-05-21T01:30");
    expect(formatEventDate(lateUtcIso!)).toEqual({
      day: "21",
      month: "MAY",
      year: "2026",
    });
    expect(formatEventTime(lateUtcIso!)).toBe("01:30");

    // Exact Nairobi midnight (00:00) is 21:00 UTC previous day
    const midnightIso = nairobiInputToIso("2026-05-21T00:00");
    expect(midnightIso).toBe("2026-05-20T21:00:00.000Z");
    expect(isoToNairobiInput(midnightIso)).toBe("2026-05-21T00:00");
    expect(formatEventTime(midnightIso!)).toBe("00:00");
    expect(formatEventDate(midnightIso!)).toEqual({
      day: "21",
      month: "MAY",
      year: "2026",
    });

    // New Year crossing: 01:00 Jan 1 Nairobi is 22:00 Dec 31 UTC
    const newYearIso = nairobiInputToIso("2026-01-01T01:00");
    expect(newYearIso).toBe("2025-12-31T22:00:00.000Z");
    expect(isoToNairobiInput(newYearIso)).toBe("2026-01-01T01:00");
    expect(formatEventDate(newYearIso!)).toEqual({
      day: "1",
      month: "JAN",
      year: "2026",
    });
  });
});
