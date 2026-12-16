import type { Card, CardKind, CardTier } from "./types";

/** Locked card finishes — custom colors are allowed via the editor on top of these. */
export const TIER_GRADIENTS: Record<CardTier, string> = {
  platinum: "linear-gradient(135deg, #EDEDF1 0%, #CFCFD8 45%, #B8B8C4 100%)",
  silver: "linear-gradient(135deg, #E9EDF4 0%, #CBD3E0 50%, #B4BECF 100%)",
  gold: "linear-gradient(135deg, #F3DA96 0%, #DDB65E 50%, #C49A3C 100%)",
};

export function cardBackground(card: Pick<Card, "tier" | "color">): string {
  return card.color && card.color.trim() !== "" ? card.color : TIER_GRADIENTS[card.tier];
}

function digits(n: number): string {
  let out = "";
  for (let i = 0; i < n; i++) out += Math.floor(Math.random() * 10).toString();
  return out;
}

/** Generates believable card numbers for newly created cards. */
export function genCardNumbers(): { pan: string; last4: string; exp: string; cvv: string; pin: string } {
  const pan = `5326 ${digits(4)} ${digits(4)} ${digits(4)}`;
  const now = new Date();
  const exp = `${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getFullYear() + 4).slice(2)}`;
  return { pan, last4: digits(4), exp, cvv: digits(3), pin: digits(4) };
}

export const CARD_KINDS: CardKind[] = ["Physical", "Virtual"];
export const CARD_TIERS: CardTier[] = ["platinum", "silver", "gold"];
