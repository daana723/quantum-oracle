import { beforeEach, describe, expect, it } from "vitest";
import {
  daysRemaining,
  hasAccess,
  readingsRemaining,
  recordReading,
  redeemCode,
  type TrialState,
} from "./trial";

const freshTrial = (): TrialState => ({ startedAt: Date.now(), readingsUsed: 0, unlocked: false });

describe("trial limits", () => {
  beforeEach(() => localStorage.clear());

  it("starts with 7 days and 5 readings", () => {
    const state = freshTrial();
    expect(daysRemaining(state)).toBe(7);
    expect(readingsRemaining(state)).toBe(5);
    expect(hasAccess(state)).toBe(true);
  });

  it("locks readings after the five-reading budget is used", () => {
    const state = { ...freshTrial(), readingsUsed: 5 };
    expect(readingsRemaining(state)).toBe(0);
    expect(hasAccess(state)).toBe(false);
  });

  it("locks readings after seven days even when no readings were used", () => {
    const state = { ...freshTrial(), startedAt: Date.now() - 7 * 86_400_000 };
    expect(daysRemaining(state)).toBe(0);
    expect(hasAccess(state)).toBe(false);
  });

  it("consumes and saves exactly one reading per completed reading", () => {
    const state = { ...freshTrial(), readingsUsed: 4 };
    const next = recordReading(state);
    expect(next.readingsUsed).toBe(5);
    expect(hasAccess(next)).toBe(false);
    expect(JSON.parse(localStorage.getItem("qv-trial-v1") ?? "null")).toEqual(next);
  });

  it("keeps an expired trial unlocked after a valid code and accepts case-insensitive input", () => {
    const state: TrialState = {
      startedAt: Date.now() - 8 * 86_400_000,
      readingsUsed: 5,
      unlocked: false,
    };
    const unlocked = redeemCode(state, "  veil-lifetime  ");
    expect(unlocked?.unlocked).toBe(true);
    expect(unlocked && hasAccess(unlocked)).toBe(true);
    expect(JSON.parse(localStorage.getItem("qv-trial-v1") ?? "null").unlocked).toBe(true);
  });

  it("rejects an unknown code without changing access", () => {
    const state = freshTrial();
    expect(redeemCode(state, "NOT-A-CODE")).toBeNull();
    expect(localStorage.getItem("qv-trial-v1")).toBeNull();
  });
});
