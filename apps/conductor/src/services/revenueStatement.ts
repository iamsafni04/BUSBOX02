// Read the conductor's delivery ledger and account payouts without applying demo rates.
import { conductorRequest } from "./dashboardService";
import type { RevenueEntry, TripRevenue } from "./revenueService";

/** Require complete labels and identifiers before displaying financial records. */
function text(value: unknown) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Missing statement field");
  return value.trim();
}

/** Only accept timestamps with an explicit timezone. */
function timestamp(value: unknown) {
  const date = text(value);
  if (!Number.isFinite(Date.parse(date)) || !/(Z|[+-]\d\d:\d\d)$/.test(date)) throw new Error("Invalid date");
  return date;
}

/** Supabase bigint amounts may be serialized as decimal strings. */
function minor(value: unknown) {
  const amount = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0) throw new Error("Invalid amount");
  return amount;
}

/** Keep payouts separate: a settlement pays existing earnings, not a second credit. */
export function readStatement(data: Record<string, unknown>, conductorId: string) {
  if (data.conductorId !== conductorId || !Array.isArray(data.entries) || !Array.isArray(data.settlements)) {
    throw new Error("Invalid statement");
  }
  const ids = new Set<string>();
  function unique(key: string) {
    if (ids.has(key)) throw new Error("Duplicate financial record");
    ids.add(key);
  }
  const deliveryCredits: TripRevenue["deliveryCredits"] = [];
  const transactions: RevenueEntry[] = [];
  let credits = 0;
  let penalties = 0;
  for (const row of data.entries) {
    if (row.conductorId !== conductorId) throw new Error("Wrong conductor");
    const id = text(row.id);
    unique("entry:" + id);
    const amount = minor(row.amountMinor);
    const deliveredAt = timestamp(row.occurredAt);
    if (row.kind === "DELIVER") {
      unique("event:" + text(row.eventId));
      const credit = { id, deliveredAt, type: "Delivery credit" as const, reference: text(row.reference),
        description: text(row.stop), method: text(row.method), amountLkr: amount / 100 };
      deliveryCredits.push(credit);
      transactions.push(credit);
      credits += amount;
    } else if (row.kind === "PENALTY") {
      unique("exception:" + text(row.exceptionId));
      transactions.push({ id, deliveredAt, type: "Penalty", description: text(row.reason),
        reference: row.reference == null ? undefined : text(row.reference), amountLkr: -amount / 100 });
      penalties += amount;
    } else throw new Error("Unexpected ledger entry");
  }
  if (![credits, penalties].every(Number.isSafeInteger)) throw new Error("Invalid statement total");
  const settlements = data.settlements.map(row => {
    if (row.recipientProfileId !== conductorId || row.category !== "CONDUCTOR_PAYOUT" ||
        !["PENDING", "PAID"].includes(row.status)) throw new Error("Invalid payout");
    const reference = text(row.reference);
    unique("payout:" + reference);
    return { reference, status: text(row.status), amountLkr: minor(row.amountMinor) / 100,
      date: timestamp(row.status === "PAID" ? row.settledAt : row.createdAt) };
  }).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  transactions.sort((a, b) => Date.parse(b.deliveredAt!) - Date.parse(a.deliveredAt!));
  deliveryCredits.sort((a, b) => Date.parse(b.deliveredAt) - Date.parse(a.deliveredAt));
  return { settlements, deliveryCredits, transactions, deliveryRevenueLkr: credits / 100,
    penaltiesLkr: penalties / 100, netRevenueLkr: (credits - penalties) / 100 };
}

/** Load a complete statement using the signed-in user's access token. */
export async function loadStatement(token: string, id: string, signal: AbortSignal) {
  return readStatement(await conductorRequest(token, "/v1/me/revenue", signal), id);
}

/** Fixed fictional examples for the development-only preview, never a live fallback. */
export function sampleStatement() {
  const conductorId = "sample";
  return readStatement({ conductorId, entries: [
    { conductorId, id: "1", eventId: "a", kind: "DELIVER", reference: "BBX-2026-1043", stop: "Dambulla",
      method: "Receiver OTP", occurredAt: "2026-12-28T06:20:00Z", amountMinor: 18550 },
    { conductorId, id: "2", eventId: "b", kind: "DELIVER", reference: "BBX-2026-1044", stop: "Galewala",
      method: "Bill QR", occurredAt: "2026-12-28T05:40:00Z", amountMinor: 12000 },
    { conductorId, id: "3", exceptionId: "c", kind: "PENALTY", reference: "BBX-2026-1032",
      reason: "Damaged parcel", occurredAt: "2026-12-28T07:15:00Z", amountMinor: 4500 },
  ], settlements: [
    { recipientProfileId: conductorId, category: "CONDUCTOR_PAYOUT", reference: "PAY-002", status: "PENDING",
      amountMinor: 26050, createdAt: "2026-12-28T08:00:00Z" },
    { recipientProfileId: conductorId, category: "CONDUCTOR_PAYOUT", reference: "PAY-001", status: "PAID",
      amountMinor: 75000, settledAt: "2026-12-21T08:00:00Z" },
  ] }, conductorId);
}
