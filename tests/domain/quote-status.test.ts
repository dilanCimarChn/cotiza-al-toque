import { describe, expect, it } from "vitest";
import {
  InvalidTransitionError,
  QUOTE_STATUSES,
  TERMINAL_STATUSES,
  allowedTransitions,
  canTransition,
  initialHistoryEntry,
  transitionQuote,
  type Actor,
  type QuoteStatus,
  type TransitionableQuote,
} from "@/domain/quote-status";

const NOW = new Date("2026-12-21T15:00:00.000Z");
const provider: Actor = { type: "provider", id: "prov_carp01" };
const client: Actor = { type: "client", id: "phone:…0001" };
const system: Actor = { type: "system", id: "system" };
const payment: Actor = { type: "payment", id: "mock_pay_1" };
const agent: Actor = { type: "agent", id: "agent" };

function quoteIn(status: QuoteStatus, currentVersion = 1): TransitionableQuote {
  return { status, currentVersion, history: [] };
}

describe("quote state machine", () => {
  it("runs the full happy path and records every step", () => {
    let q: TransitionableQuote = {
      status: "COLLECTING_INFO",
      currentVersion: 1,
      history: [initialHistoryEntry("COLLECTING_INFO", agent, NOW)],
    };
    q = transitionQuote(q, { to: "DRAFT", actor: agent, now: NOW });
    q = transitionQuote(q, { to: "PROVIDER_REVIEW", actor: system, now: NOW });
    q = transitionQuote(q, { to: "CHANGES_REQUESTED", actor: provider, now: NOW, note: "sube mano de obra" });
    q = { ...q, currentVersion: 2 };
    q = transitionQuote(q, { to: "PROVIDER_REVIEW", actor: system, now: NOW });
    q = transitionQuote(q, {
      to: "SENT_TO_CLIENT",
      actor: provider,
      now: NOW,
      context: { hasPendingPrices: false, actingOnVersion: 2 },
    });
    q = transitionQuote(q, { to: "ACCEPTED", actor: client, now: NOW, context: { actingOnVersion: 2 } });
    q = transitionQuote(q, { to: "DEPOSIT_PAID", actor: payment, now: NOW });

    expect(q.status).toBe("DEPOSIT_PAID");
    expect(q.history.map((h) => h.to)).toEqual([
      "COLLECTING_INFO",
      "DRAFT",
      "PROVIDER_REVIEW",
      "CHANGES_REQUESTED",
      "PROVIDER_REVIEW",
      "SENT_TO_CLIENT",
      "ACCEPTED",
      "DEPOSIT_PAID",
    ]);
    const changes = q.history[3];
    expect(changes).toMatchObject({ from: "PROVIDER_REVIEW", actor: provider, note: "sube mano de obra" });
    expect(q.history[5]).toMatchObject({ version: 2, at: NOW.toISOString() });
  });

  it("does not mutate the input quote", () => {
    const q = quoteIn("DRAFT");
    transitionQuote(q, { to: "PROVIDER_REVIEW", actor: system, now: NOW });
    expect(q.status).toBe("DRAFT");
    expect(q.history).toHaveLength(0);
  });

  it.each<[QuoteStatus, QuoteStatus, Actor]>([
    ["COLLECTING_INFO", "SENT_TO_CLIENT", provider],
    ["DRAFT", "SENT_TO_CLIENT", provider],
    ["DRAFT", "ACCEPTED", client],
    ["PROVIDER_REVIEW", "ACCEPTED", client],
    ["SENT_TO_CLIENT", "DEPOSIT_PAID", payment],
    ["ACCEPTED", "SENT_TO_CLIENT", provider],
  ])("rejects %s → %s", (from, to, actor) => {
    expect(() =>
      transitionQuote(quoteIn(from), { to, actor, now: NOW, context: { hasPendingPrices: false } }),
    ).toThrow(InvalidTransitionError);
  });

  it("only lets the right actor make each decision", () => {
    expect(canTransition("PROVIDER_REVIEW", "SENT_TO_CLIENT", "provider")).toBe(true);
    expect(canTransition("PROVIDER_REVIEW", "SENT_TO_CLIENT", "client")).toBe(false);
    expect(canTransition("PROVIDER_REVIEW", "SENT_TO_CLIENT", "agent")).toBe(false);
    expect(canTransition("SENT_TO_CLIENT", "ACCEPTED", "provider")).toBe(false);
    expect(canTransition("SENT_TO_CLIENT", "ACCEPTED", "client")).toBe(true);
    expect(canTransition("ACCEPTED", "DEPOSIT_PAID", "client")).toBe(false);
    expect(canTransition("ACCEPTED", "DEPOSIT_PAID", "payment")).toBe(true);
  });

  it("never sends to the client while prices are pending or unchecked", () => {
    const q = quoteIn("PROVIDER_REVIEW");
    expect(() =>
      transitionQuote(q, { to: "SENT_TO_CLIENT", actor: provider, now: NOW, context: { hasPendingPrices: true } }),
    ).toThrow(/precios pendientes/);
    expect(() => transitionQuote(q, { to: "SENT_TO_CLIENT", actor: provider, now: NOW })).toThrow(
      /precios pendientes/,
    );
  });

  it("rejects decisions taken on an outdated version", () => {
    const q = quoteIn("SENT_TO_CLIENT", 3);
    expect(() =>
      transitionQuote(q, { to: "ACCEPTED", actor: client, now: NOW, context: { actingOnVersion: 2 } }),
    ).toThrow(/versión 2 ya no está vigente/);
  });

  it("treats paid, rejected and expired quotes as final", () => {
    for (const status of TERMINAL_STATUSES) {
      expect(allowedTransitions(status)).toHaveLength(0);
    }
  });

  it("lets the system expire every non-final status", () => {
    for (const status of QUOTE_STATUSES.filter((s) => !TERMINAL_STATUSES.includes(s))) {
      expect(canTransition(status, "EXPIRED", "system")).toBe(true);
      expect(canTransition(status, "EXPIRED", "client")).toBe(false);
    }
  });
});
