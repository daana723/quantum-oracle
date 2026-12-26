import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveCardSlug } from "@/data/cardRoutes";
import { SITE_URL } from "./site";

const read = (file: string) => readFileSync(file, "utf8");

describe("public address", () => {
  it("is used by every sitemap entry, and every card link exists", () => {
    const urls = [...read("public/sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith(`${SITE_URL}/`)).toBe(true);
      const slug = url.split("/cards/")[1];
      if (slug) expect(resolveCardSlug(slug), slug).toBeDefined();
    }
  });

  it("is used by robots.txt and the share image", () => {
    expect(read("public/robots.txt")).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
    expect(read("index.html").split(`content="${SITE_URL}/og-image.webp"`)).toHaveLength(3);
  });
});
