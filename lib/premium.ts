// All Premium offers live here. Edit prices, names and days in this one file.
// Keep each id short and never change an id after people have bought it.

export const PREMIUM_CURRENCY = "USD";

export type PremiumPlan = {
  id: string;
  name: string;
  price: string; // USD with 2 decimals, as a string
  days: number; // how much Premium time this adds
  credits: number; // bundled credits, added to the balance and never expire
  blurb: string;
  badge?: string; // small label on the card, e.g. "Best value"
};

export const PLANS: PremiumPlan[] = [
  {
    id: "monthly",
    name: "Monthly",
    price: "4.99",
    days: 30,
    credits: 0, // the cheapest plan has no bundled credits
    blurb: "Try Premium for a month.",
  },
  {
    id: "quarterly",
    name: "3 Months",
    price: "12.99",
    days: 90,
    credits: 20,
    blurb: "Perfect for a season of celebrations.",
    badge: "Popular",
  },
  {
    id: "yearly",
    name: "Yearly",
    price: "39.99",
    days: 365,
    credits: 100,
    blurb: "A whole year of Premium.",
    badge: "Best value",
  },
];

export function getPlan(id: unknown): PremiumPlan | undefined {
  return PLANS.find((p) => p.id === id);
}