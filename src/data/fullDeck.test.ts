import { describe, it, expect, beforeEach, vi } from "vitest";
import { getDeck, minorAsTarot, getDeckMode, setDeckMode } from "./fullDeck";
import { majorArcana, selectCardWithIntent, selectEchoCards } from "./tarotCards";
import { cardImages } from "@/assets/cards";

vi.mock("@/lib/quantumEntropy", () => ({ randomInt: vi.fn(async () => 0) }));

describe("deck modes", () => {
  beforeEach(() => localStorage.clear());
  it("defaults to Major Arcana for new visitors", () => expect(getDeckMode()).toBe("major"));
  it("remembers Full deck and can switch back to Major without rebuilding", () => {
    setDeckMode("full");
    expect(getDeckMode()).toBe("full");
    expect(getDeck(getDeckMode())).toHaveLength(78);
    setDeckMode("major");
    expect(getDeckMode()).toBe("major");
    expect(getDeck(getDeckMode())).toHaveLength(22);
  });
  it("Major Arcana mode has 22 cards, each with active artwork", () => {
    const major = getDeck("major");
    expect(major).toHaveLength(22);
    for (const card of major) expect(cardImages[card.id]).toBeTruthy();
  });
  it("Full deck has 78 unique cards, each Minor with art and prose", () => {
    const full = getDeck("full");
    expect(full).toHaveLength(78);
    expect(new Set(full.map((c) => c.id)).size).toBe(78);
    for (const c of minorAsTarot) { expect(c.image).toBeTruthy(); expect(c.meaning.length).toBeGreaterThan(10); }
  });
  it("draws a Minor card with prose and unique echoes from the full deck", async () => {
    const deck = getDeck("full");
    const card = await selectCardWithIntent(null, majorArcana.map((c) => c.id), deck);
    expect(card.arcana).toBe("minor");
    expect(card.image).toBeTruthy();
    expect(card.meaning.length).toBeGreaterThan(10);
    const echoes = await selectEchoCards(card, null, 2, deck);
    expect(new Set([card.id, ...echoes.map((c) => c.id)]).size).toBe(3);
  });
});
