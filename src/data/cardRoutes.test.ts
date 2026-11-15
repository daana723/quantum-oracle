import { describe, expect, it } from "vitest";
import { majorArcana } from "./tarotCards";
import { getCardSlug, resolveCardSlug } from "./cardRoutes";

describe("interpretation links", () => {
  it("resolves canonical and legacy links for all 22 Major Arcana", () => {
    expect(majorArcana).toHaveLength(22);
    for (const card of majorArcana) {
      const slug = getCardSlug(card.id);
      expect(resolveCardSlug(slug)?.[0]).toBe(String(card.id));
      expect(resolveCardSlug(slug?.replace(/^the-/, ""))?.[0]).toBe(String(card.id));
    }
  });
  it("does not resolve missing or unknown cards", () => {
    expect(resolveCardSlug(undefined)).toBeUndefined();
    expect(resolveCardSlug("not-a-card")).toBeUndefined();
  });
});