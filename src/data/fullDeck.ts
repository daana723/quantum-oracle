// Optional full 78-card deck. Major Arcana stay the default reading deck;
// Minor cards get numeric ids from 100 so they never collide with Majors (0–21).
import { majorArcana, type TarotCard } from "./tarotCards";
import { minorArcana } from "./minorArcanaCards";
import { getMinorProse, suitElements } from "./minorArcanaProse";
import { minorCardImages } from "@/assets/minor";

export type DeckMode = "major" | "full";
const KEY = "qv-deck-mode";

export function getDeckMode(): DeckMode {
  try { return localStorage.getItem(KEY) === "full" ? "full" : "major"; } catch { return "major"; }
}
export function setDeckMode(mode: DeckMode) {
  try { localStorage.setItem(KEY, mode); } catch { /* ignore */ }
}

const suitThemes = { wands: ["career", "change"], cups: ["love", "self"], swords: ["clarity", "shadow"], pentacles: ["career", "self"] } as const;
const suitRulers = { wands: "Mars", cups: "Moon", swords: "Mercury", pentacles: "Saturn" } as const;

export const minorAsTarot: TarotCard[] = minorArcana.map((m, i) => {
  const p = getMinorProse(m.id);
  if (!p) throw new Error(`Missing Minor Arcana prose: ${m.id}`);
  const s = suitElements[m.suit];
  return {
    id: 100 + i,
    name: m.name,
    keywords: p.keywords,
    meaning: p.meaning,
    reversedMeaning: p.reversedMeaning,
    symbolism: `A Minor Arcana card of ${m.suit} — the realm of ${s.focus}. Where the Major Arcana name the great arc, this card names an everyday step within it.`,
    themes: [...suitThemes[m.suit]],
    planetaryRuler: suitRulers[m.suit],
    element: s.element,
    image: minorCardImages[m.id],
    arcana: "minor",
  };
});

export function getDeck(mode: DeckMode): TarotCard[] {
  return mode === "full" ? [...majorArcana, ...minorAsTarot] : majorArcana;
}
