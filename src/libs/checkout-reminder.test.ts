import { describe, expect, it } from "vitest";
import { isWithinSendHours, selectReminderTargets, vietnamHour, type ReminderCandidate } from "./checkout-reminder";
import { renderCheckoutReminderEmail } from "./email-templates/checkout-reminder";

const order = (over: Partial<ReminderCandidate>): ReminderCandidate => ({
  orderId: 1,
  userId: "u1",
  email: "parent@example.com",
  isPro: false,
  amount: 299000,
  cartCode: "SEVQR1",
  createdAt: new Date("2026-12-03T12:00:00Z"),
  ...over,
});

describe("selectReminderTargets", () => {
  it("keeps only the latest pending order of each user", () => {
    const targets = selectReminderTargets(
      [
        order({ orderId: 10, createdAt: new Date("2026-12-03T12:00:00Z") }),
        order({ orderId: 11, createdAt: new Date("2026-12-03T12:05:00Z") }),
        order({ orderId: 12, userId: "u2", createdAt: new Date("2026-12-03T11:00:00Z") }),
      ],
      new Set(),
    );
    expect(targets.map((t) => t.orderId)).toEqual([12, 11]);
  });

  it("skips Premium users and excluded users", () => {
    const targets = selectReminderTargets(
      [order({ userId: "pro", isPro: true }), order({ userId: "paid" }), order({ userId: "ok", orderId: 3 })],
      new Set(["paid"]),
    );
    expect(targets.map((t) => t.orderId)).toEqual([3]);
  });

  it("caps the number of reminders", () => {
    const many = Array.from({ length: 5 }, (_, i) => order({ userId: `u${i}`, orderId: i }));
    expect(selectReminderTargets(many, new Set(), 2)).toHaveLength(2);
  });
});

describe("send hours (Vietnam time)", () => {
  it("converts UTC to Vietnam hour", () => {
    expect(vietnamHour(new Date("2026-12-03T00:30:00Z"))).toBe(7);
    expect(vietnamHour(new Date("2026-12-03T13:59:00Z"))).toBe(20);
  });

  it("sends from 08:00 up to 21:00", () => {
    expect(isWithinSendHours(new Date("2026-12-03T00:59:00Z"))).toBe(false); // 07:59
    expect(isWithinSendHours(new Date("2026-12-03T01:00:00Z"))).toBe(true); // 08:00
    expect(isWithinSendHours(new Date("2026-12-03T13:59:00Z"))).toBe(true); // 20:59
    expect(isWithinSendHours(new Date("2026-12-03T14:00:00Z"))).toBe(false); // 21:00
  });
});

describe("renderCheckoutReminderEmail", () => {
  it("includes the transfer code, amount and a link back to the order", () => {
    const html = renderCheckoutReminderEmail({ orderId: 42, amount: 299000, cartCode: "SEVQR42" });
    expect(html).toContain("SEVQR42");
    expect(html).toContain("299.000 VND");
    expect(html).toContain("/upgrade/checkout?orderId=42");
    expect(html).toContain("amount=299000&des=SEVQR42");
  });
});
