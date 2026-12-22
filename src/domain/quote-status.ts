/**
 * Quote lifecycle. Every status change in the system MUST go through
 * `transitionQuote` so invalid moves are rejected in one place and every
 * change leaves an audit entry with date and author.
 */

export const QUOTE_STATUSES = [
  "COLLECTING_INFO",
  "DRAFT",
  "PROVIDER_REVIEW",
  "CHANGES_REQUESTED",
  "SENT_TO_CLIENT",
  "ACCEPTED",
  "DEPOSIT_PAID",
  "REJECTED",
  "EXPIRED",
] as const;

export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const ACTORS = ["system", "agent", "provider", "client", "payment"] as const;
export type ActorType = (typeof ACTORS)[number];

export interface Actor {
  type: ActorType;
  /** Stable, non-sensitive id (provider id, "phone:…1234", payment ref). Never a full phone number. */
  id: string;
}

export interface StatusHistoryEntry {
  from: QuoteStatus | null;
  to: QuoteStatus;
  at: string; // ISO-8601
  actor: Actor;
  /** Quote version the change applies to. */
  version: number;
  note?: string;
}

export const STATUS_LABELS: Record<QuoteStatus, string> = {
  COLLECTING_INFO: "Recopilando datos",
  DRAFT: "Borrador",
  PROVIDER_REVIEW: "En revisión del proveedor",
  CHANGES_REQUESTED: "Cambios solicitados",
  SENT_TO_CLIENT: "Enviada al cliente",
  ACCEPTED: "Aceptada",
  DEPOSIT_PAID: "Anticipo pagado",
  REJECTED: "Rechazada",
  EXPIRED: "Vencida",
};

interface TransitionRule {
  to: QuoteStatus;
  actors: readonly ActorType[];
}

const ALL_EXPIRE: TransitionRule = { to: "EXPIRED", actors: ["system"] };

const RULES: Record<QuoteStatus, readonly TransitionRule[]> = {
  COLLECTING_INFO: [{ to: "DRAFT", actors: ["agent", "system"] }, ALL_EXPIRE],
  DRAFT: [{ to: "PROVIDER_REVIEW", actors: ["system", "agent"] }, ALL_EXPIRE],
  PROVIDER_REVIEW: [
    { to: "SENT_TO_CLIENT", actors: ["provider"] },
    { to: "CHANGES_REQUESTED", actors: ["provider"] },
    ALL_EXPIRE,
  ],
  // A change (by the provider or asked by the client) always produces a new
  // version that goes back to the provider before reaching the client again.
  CHANGES_REQUESTED: [{ to: "PROVIDER_REVIEW", actors: ["system", "agent", "provider"] }, ALL_EXPIRE],
  SENT_TO_CLIENT: [
    { to: "ACCEPTED", actors: ["client"] },
    { to: "REJECTED", actors: ["client"] },
    { to: "CHANGES_REQUESTED", actors: ["client"] },
    ALL_EXPIRE,
  ],
  ACCEPTED: [{ to: "DEPOSIT_PAID", actors: ["payment"] }, ALL_EXPIRE],
  DEPOSIT_PAID: [],
  REJECTED: [],
  EXPIRED: [],
};

export const TERMINAL_STATUSES: readonly QuoteStatus[] = ["DEPOSIT_PAID", "REJECTED", "EXPIRED"];

export function allowedTransitions(from: QuoteStatus): readonly TransitionRule[] {
  return RULES[from];
}

export function canTransition(from: QuoteStatus, to: QuoteStatus, actor: ActorType): boolean {
  return RULES[from].some((rule) => rule.to === to && rule.actors.includes(actor));
}

export class InvalidTransitionError extends Error {
  constructor(
    readonly from: QuoteStatus,
    readonly to: QuoteStatus,
    readonly actor: ActorType,
    reason?: string,
  ) {
    super(reason ?? `Transición no permitida: ${from} → ${to} por ${actor}`);
    this.name = "InvalidTransitionError";
  }
}

/** Facts about the quote that some transitions depend on. */
export interface TransitionContext {
  /** True if any line still has "precio pendiente". */
  hasPendingPrices?: boolean;
  /** Version the actor is acting on; must match the current one for client/provider decisions. */
  actingOnVersion?: number;
}

export interface TransitionableQuote {
  status: QuoteStatus;
  currentVersion: number;
  history: readonly StatusHistoryEntry[];
}

export interface TransitionInput {
  to: QuoteStatus;
  actor: Actor;
  now: Date;
  note?: string;
  context?: TransitionContext;
}

/**
 * Pure function: returns the next status and history, or throws
 * InvalidTransitionError. Persistence is the caller's job.
 */
export function transitionQuote<T extends TransitionableQuote>(quote: T, input: TransitionInput): T {
  const { to, actor, now, note, context = {} } = input;
  const from = quote.status;

  if (!canTransition(from, to, actor.type)) {
    throw new InvalidTransitionError(from, to, actor.type);
  }

  if (
    context.actingOnVersion !== undefined &&
    context.actingOnVersion !== quote.currentVersion
  ) {
    throw new InvalidTransitionError(
      from,
      to,
      actor.type,
      `La versión ${context.actingOnVersion} ya no está vigente (actual: ${quote.currentVersion})`,
    );
  }

  if (to === "SENT_TO_CLIENT" && context.hasPendingPrices !== false) {
    // Callers must state explicitly that no price is pending.
    throw new InvalidTransitionError(
      from,
      to,
      actor.type,
      "No se puede enviar al cliente: hay precios pendientes o no se verificaron",
    );
  }

  const entry: StatusHistoryEntry = {
    from,
    to,
    at: now.toISOString(),
    actor,
    version: quote.currentVersion,
    ...(note ? { note } : {}),
  };

  return { ...quote, status: to, history: [...quote.history, entry] };
}

/** First history entry for a brand-new quote. */
export function initialHistoryEntry(
  status: Extract<QuoteStatus, "COLLECTING_INFO" | "DRAFT">,
  actor: Actor,
  now: Date,
): StatusHistoryEntry {
  return { from: null, to: status, at: now.toISOString(), actor, version: 1 };
}
