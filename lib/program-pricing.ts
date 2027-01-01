import { z } from "zod";

export function discountedPrice(price: number, percent: number) {
  return Math.round(price * (100 - percent)) / 100;
}

export function formatAmountInput(value: string) {
  const clean = value.replace(/,/g, "").replace(/[^\d.]/g, "");
  const [whole, ...fraction] = clean.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction.length ? `${grouped}.${fraction.join("").slice(0, 2)}` : grouped;
}

export function formatNaira(value: number) {
  return `₦${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(value)}`;
}

export const programTierSchema = z.object({
  name: z.string().trim().min(1, "Enter a package name.").max(80),
  rooms: z.array(z.object({
    label: z.string().trim().min(1, "Enter a room option.").max(80),
    price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter a valid price.").refine((value) => Number(value) > 0 && Number(value) < 10000000000, "Enter a positive price under 10 billion."),
    originalPrice: z.string().refine((value) => !value || (/^\d+(\.\d{1,2})?$/.test(value) && Number(value) < 10000000000), "Enter a valid original price."),
  })).min(1).max(20),
});

export const programPricingSchema = z.object({
  mode: z.enum(["fixed", "tiers", "quote"]),
  tiers: z.array(programTierSchema).max(20),
}).superRefine((value, ctx) => {
  if (value.mode === "tiers" && !value.tiers.length) ctx.addIssue({ code: "custom", path: ["tiers"], message: "Add at least one package." });
  const names = value.tiers.map((tier) => tier.name.toLowerCase());
  if (new Set(names).size !== names.length) ctx.addIssue({ code: "custom", path: ["tiers"], message: "Package names must be unique." });
  for (const tier of value.tiers) {
    const labels = tier.rooms.map((room) => room.label.toLowerCase());
    if (new Set(labels).size !== labels.length) ctx.addIssue({ code: "custom", path: ["tiers"], message: "Room options must be unique within each package." });
  }
});

export type ProgramTier = z.infer<typeof programTierSchema>;
export type ProgramPricing = z.infer<typeof programPricingSchema>;

export function lowestTierPrice(tiers: ProgramTier[]) {
  const prices = tiers.flatMap((tier) => tier.rooms.map((room) => Number(room.price))).filter((price) => price > 0);
  return prices.length ? Math.min(...prices) : 0;
}
