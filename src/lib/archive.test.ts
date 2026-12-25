import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { EVENT_GRACE_DAYS, isPastEvent, isArchivedAnnouncement, isArchivedEvent } from "./archive";

describe("archive helpers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("marks events past once the grace period has elapsed", () => {
    const pastBeyondGrace = new Date(
      Date.now() - EVENT_GRACE_DAYS * 24 * 60 * 60 * 1000 - 1000,
    ).toISOString();

    expect(isPastEvent(pastBeyondGrace)).toBe(true);
    expect(isArchivedEvent({ archived: false, event_date: pastBeyondGrace })).toBe(true);
  });

  it("keeps future events active", () => {
    const future = "2026-05-25T10:00:00.000Z";

    expect(isPastEvent(future)).toBe(false);
    expect(isArchivedEvent({ archived: false, event_date: future })).toBe(false);
  });

  it("keeps events within the grace period active", () => {
    const withinGrace = "2026-05-19T18:00:00.000Z"; // 18h ago (< 1 day)
    const exactBoundary = new Date(
      Date.now() - EVENT_GRACE_DAYS * 24 * 60 * 60 * 1000,
    ).toISOString();

    expect(isPastEvent(withinGrace)).toBe(false);
    expect(isArchivedEvent({ archived: false, event_date: withinGrace })).toBe(false);
    expect(isPastEvent(exactBoundary)).toBe(false);
    expect(isArchivedEvent({ archived: false, event_date: exactBoundary })).toBe(false);
  });

  it("respects the manual archived flag regardless of date", () => {
    expect(
      isArchivedEvent({ archived: true, event_date: "2026-06-01T10:00:00.000Z" }),
    ).toBe(true);
    expect(isArchivedEvent({ archived: true, event_date: null })).toBe(true);
  });

  it("treats null or missing dates as not past", () => {
    expect(isPastEvent(null)).toBe(false);
    expect(isPastEvent(undefined)).toBe(false);
    expect(isArchivedEvent({ archived: false, event_date: null })).toBe(false);
    expect(isArchivedEvent({})).toBe(false);
  });

  it("archives announcements after 90 days, or when set by hand", () => {
    expect(isArchivedAnnouncement({ date: "2026-02-18" })).toBe(true);
    expect(isArchivedAnnouncement({ date: "2026-02-20" })).toBe(false);
    expect(isArchivedAnnouncement({ date: "2026-05-19", archived: true })).toBe(true);
  });
});
