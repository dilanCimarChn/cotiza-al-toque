/**
 * Billing units shared by every trade. Adding a trade never needs a new unit:
 * carpentry, plumbing, large-format printing and software all fit these six.
 */
export const UNITS = ["hora", "pieza", "metro", "m2", "paquete", "visita"] as const;

export type Unit = (typeof UNITS)[number];

export const UNIT_LABELS: Record<Unit, { singular: string; plural: string; short: string }> = {
  hora: { singular: "hora", plural: "horas", short: "h" },
  pieza: { singular: "pieza", plural: "piezas", short: "pza" },
  metro: { singular: "metro", plural: "metros", short: "m" },
  m2: { singular: "metro cuadrado", plural: "metros cuadrados", short: "m²" },
  paquete: { singular: "paquete", plural: "paquetes", short: "paq" },
  visita: { singular: "visita", plural: "visitas", short: "vis" },
};

export function isUnit(value: unknown): value is Unit {
  return typeof value === "string" && (UNITS as readonly string[]).includes(value);
}
