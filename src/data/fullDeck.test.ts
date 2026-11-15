import { describe, it, expect } from "vitest";
import { getDeck, minorAsTarot } from "./fullDeck";

describe("deck modes", () => {
  it("Major Arcana mode has 22 cards", () => expect(getDeck("major")).toHaveLength(22));
  it("Full deck has 78 unique cards, each Minor with art and prose", () => {
    const full = getDeck("full");
    expect(full).toHaveLength(78);
    expect(new Set(full.map((c) => c.id)).size).toBe(78);
    for (const c of minorAsTarot) { expect(c.image).toBeTruthy(); expect(c.meaning.length).toBeGreaterThan(10); }
  });
});
