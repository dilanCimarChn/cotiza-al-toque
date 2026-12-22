import { describe, expect, it } from "vitest";
import { formatBs, formatQuantity } from "@/lib/format";
import { buildWaMeLink, extractProviderCode, startMessage } from "@/lib/whatsapp-link";

describe("formatBs", () => {
  it("formats integer centavos as bolivianos", () => {
    expect(formatBs(123450)).toBe("Bs 1.234,50");
    expect(formatBs(350)).toBe("Bs 3,50");
    expect(formatBs(0)).toBe("Bs 0,00");
  });

  it("refuses non-integer centavos", () => {
    expect(() => formatBs(10.5)).toThrow();
  });

  it("formats quantities with their unit", () => {
    expect(formatQuantity(2.5, "m2")).toBe("2,5 m²");
    expect(formatQuantity(3, "hora")).toBe("3 h");
  });
});

describe("wa.me links", () => {
  it("builds the link with the provider code prefilled", () => {
    expect(buildWaMeLink("+591 7000-0000", "CARP01")).toBe(
      "https://wa.me/59170000000?text=Hola%2C%20quiero%20cotizar%20con%20CARP01",
    );
  });

  it("reads the provider code back from the customer's message", () => {
    expect(extractProviderCode(startMessage("CARP01"))).toBe("CARP01");
    expect(extractProviderCode("hola, quiero cotizar con plom01 por favor")).toBe("PLOM01");
    expect(extractProviderCode("hola, tengo una fuga")).toBeNull();
  });
});
