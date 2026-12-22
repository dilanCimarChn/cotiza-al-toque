/**
 * Text the customer sends to start a quote. The provider code inside it is
 * how an incoming conversation gets linked to the right provider.
 */
export function startMessage(providerCode: string): string {
  return `Hola, quiero cotizar con ${providerCode}`;
}

/** wa.me link to the system number, with the provider's start message prefilled. */
export function buildWaMeLink(systemPhoneDigits: string, providerCode: string): string {
  const digits = systemPhoneDigits.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(startMessage(providerCode))}`;
}

/** Finds a provider code in a free-form message ("hola quiero cotizar con carp01"). */
export function extractProviderCode(text: string): string | null {
  const match = /\bcotizar\s+con\s+([A-Za-z0-9]{4,10})\b/i.exec(text);
  return match?.[1] ? match[1].toUpperCase() : null;
}
