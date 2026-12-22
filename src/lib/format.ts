import { UNIT_LABELS, type Unit } from "@/domain/units";

const bsFormatter = new Intl.NumberFormat("es-BO", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});

/** 123450 → "Bs 1.234,50". Input is always integer centavos. */
export function formatBs(cents: number): string {
  if (!Number.isInteger(cents)) throw new Error("formatBs espera centavos enteros");
  return `Bs ${bsFormatter.format(cents / 100)}`;
}

/** 2.5, "m2" → "2,5 m²" */
export function formatQuantity(quantity: number, unit: Unit): string {
  const n = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 3 }).format(quantity);
  return `${n} ${UNIT_LABELS[unit].short}`;
}
