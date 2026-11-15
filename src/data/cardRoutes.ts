import { cardInterpretations } from "./cardInterpretations";

export function getCardSlug(cardId: number): string | undefined {
  return cardInterpretations[cardId]?.slug;
}

export function resolveCardSlug(slug: string | undefined) {
  if (!slug) return undefined;
  return Object.entries(cardInterpretations).find(([, interpretation]) =>
    interpretation.slug === slug || interpretation.slug.replace(/^the-/, "") === slug
  );
}