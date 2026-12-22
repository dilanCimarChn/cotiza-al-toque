/**
 * Sample businesses for four very different trades. They prove that a new
 * trade is only data: the same units, catalog and rules serve all of them.
 * Phone numbers are fictitious (Bolivian format, 7000000X range).
 */
import type { CatalogItem, Provider } from "@/domain/schemas";
import type { Unit } from "@/domain/units";

type ItemSeed = [kind: CatalogItem["kind"], name: string, unit: Unit, priceBs: number, aliases?: string[]];

interface ProviderSeed {
  provider: Omit<Provider, "createdAt" | "updatedAt" | "currency" | "depositPercent">;
  items: ItemSeed[];
}

const COMMON_TERMS = [
  "Para iniciar el trabajo se requiere un anticipo del 50 %.",
  "El saldo se paga a la entrega del trabajo.",
];

export const DEMO_PROVIDERS: ProviderSeed[] = [
  {
    provider: {
      id: "prov_carp01",
      ownerSub: "demo-carp01",
      code: "CARP01",
      businessName: "Carpintería El Roble",
      trade: "Carpintería",
      whatsappPhone: "59170000001",
      city: "Cochabamba",
      hourlyRateCents: 5000,
      defaultEstimatedHours: 16,
      visitFeeCents: 3000,
      validityDays: 15,
      terms: [...COMMON_TERMS, "Garantía de 6 meses en herrajes y armado.", "No incluye pintura de paredes."],
    },
    items: [
      ["material", "Plancha de melamina 18 mm (1,83 × 2,44 m)", "pieza", 450, ["melamina", "melamine", "aglomerado"]],
      ["material", "Plancha de MDF 15 mm (1,83 × 2,44 m)", "pieza", 320, ["mdf", "fibrofácil"]],
      ["material", "Tapacanto PVC 22 mm", "metro", 3.5, ["canto", "cubrecanto"]],
      ["material", "Bisagra cierre suave", "pieza", 18, ["bisagra", "bisagras"]],
      ["material", "Corredera telescópica 45 cm (par)", "pieza", 45, ["riel", "rieles", "corredera"]],
      ["material", "Tirador de aluminio", "pieza", 12, ["jalador", "manija", "tirador"]],
      ["material", "Tornillería y pegamento", "paquete", 40, ["tornillos", "cola"]],
      ["service", "Armado e instalación", "hora", 50, ["mano de obra", "instalación"]],
    ],
  },
  {
    provider: {
      id: "prov_plom01",
      ownerSub: "demo-plom01",
      code: "PLOM01",
      businessName: "Plomería Flujo Rápido",
      trade: "Plomería",
      whatsappPhone: "59170000002",
      city: "La Paz",
      hourlyRateCents: 6000,
      defaultEstimatedHours: 2,
      visitFeeCents: 8000,
      validityDays: 7,
      terms: [...COMMON_TERMS, "La visita de diagnóstico se descuenta si se aprueba el trabajo.", "Garantía de 3 meses en la reparación."],
    },
    items: [
      ["material", "Tubo PVC 1/2\"", "metro", 12, ["tubo", "cañería", "tubería"]],
      ["material", "Codo PVC 1/2\"", "pieza", 4, ["codo"]],
      ["material", "Llave de paso 1/2\"", "pieza", 55, ["llave de paso", "válvula"]],
      ["material", "Cinta teflón", "pieza", 5, ["teflón"]],
      ["material", "Grifo monomando de cocina", "pieza", 280, ["grifo", "pila", "canilla", "llave"]],
      ["material", "Sifón de lavaplatos", "pieza", 35, ["sifón", "trampa"]],
      ["material", "Pegamento para PVC", "pieza", 25, ["pegamento", "cemento pvc"]],
      ["service", "Visita de diagnóstico", "visita", 80, ["visita", "revisión"]],
      ["service", "Mano de obra de plomería", "hora", 60, ["mano de obra"]],
    ],
  },
  {
    provider: {
      id: "prov_giga01",
      ownerSub: "demo-giga01",
      code: "GIGA01",
      businessName: "Gigantografías Altura",
      trade: "Gigantografías",
      whatsappPhone: "59170000003",
      city: "Santa Cruz",
      hourlyRateCents: 5000,
      defaultEstimatedHours: 1,
      visitFeeCents: 0,
      validityDays: 10,
      terms: [...COMMON_TERMS, "El cliente entrega el arte final o contrata el diseño.", "Entrega de 2 a 3 días hábiles después del anticipo."],
    },
    items: [
      ["material", "Lona front 13 oz impresa", "m2", 45, ["lona", "banner", "gigantografía"]],
      ["material", "Lona backlight impresa", "m2", 70, ["backlight", "luminoso"]],
      ["material", "Vinil adhesivo impreso", "m2", 60, ["vinil", "adhesivo", "sticker"]],
      ["material", "Vinil microperforado impreso", "m2", 75, ["microperforado", "vidrio"]],
      ["material", "Ojales metálicos (10 u.)", "paquete", 15, ["ojales", "ojalillos"]],
      ["material", "Bastidor metálico", "metro", 40, ["bastidor", "marco", "estructura"]],
      ["service", "Diseño gráfico del arte", "paquete", 150, ["diseño", "arte"]],
      ["service", "Instalación en altura", "hora", 50, ["instalación", "colocado"]],
    ],
  },
  {
    provider: {
      id: "prov_soft01",
      ownerSub: "demo-soft01",
      code: "SOFT01",
      businessName: "Código Andino",
      trade: "Desarrollo de software",
      whatsappPhone: "59170000004",
      city: "Sucre",
      hourlyRateCents: 12000,
      defaultEstimatedHours: 20,
      visitFeeCents: 0,
      validityDays: 30,
      terms: [...COMMON_TERMS, "Incluye 2 rondas de cambios de diseño.", "El hosting y el dominio se renuevan cada año."],
    },
    items: [
      ["service", "Landing page (1 página, responsiva)", "paquete", 2500, ["landing", "página web", "sitio"]],
      ["service", "Tienda online básica (hasta 50 productos)", "paquete", 7000, ["tienda", "ecommerce", "catálogo"]],
      ["service", "Dominio .com + hosting por 1 año", "paquete", 600, ["dominio", "hosting"]],
      ["service", "Integración con WhatsApp", "paquete", 800, ["whatsapp", "botón"]],
      ["service", "Mantenimiento mensual", "paquete", 400, ["soporte", "mantenimiento"]],
      ["service", "Desarrollo a medida", "hora", 120, ["programación", "desarrollo"]],
    ],
  },
];

/** Bs with up to 2 decimals → integer centavos, without floating point drift. */
export function bsToCents(bs: number): number {
  return Math.round(bs * 100);
}

export function buildDemoData(now: Date): { providers: Provider[]; items: CatalogItem[] } {
  const at = now.toISOString();
  const providers: Provider[] = [];
  const items: CatalogItem[] = [];
  for (const seed of DEMO_PROVIDERS) {
    providers.push({ ...seed.provider, currency: "BOB", depositPercent: 50, createdAt: at, updatedAt: at });
    seed.items.forEach(([kind, name, unit, priceBs, aliases = []], index) => {
      items.push({
        id: `${seed.provider.code.toLowerCase()}_item_${String(index + 1).padStart(2, "0")}`,
        providerId: seed.provider.id,
        kind,
        name,
        unit,
        priceCents: bsToCents(priceBs),
        aliases,
        active: true,
        updatedAt: at,
      });
    });
  }
  return { providers, items };
}
