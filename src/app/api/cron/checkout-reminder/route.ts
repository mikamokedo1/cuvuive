import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, inArray, isNull, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { orders, users } from "@/db/schema";
import { SUPPORT_EMAIL } from "@/libs/constants/payment";
import {
  CHECKOUT_REMINDER_SUBJECT,
  renderCheckoutReminderEmail,
} from "@/libs/email-templates/checkout-reminder";
import {
  RECENT_PAID_MS,
  REMIND_AFTER_MS,
  REMIND_WINDOW_MS,
  REMINDER_COOLDOWN_MS,
  isWithinSendHours,
  selectReminderTargets,
} from "@/libs/checkout-reminder";

function parseFromEmail(fromStr: string): { name: string; email: string } {
  const match = fromStr.match(/^([^<]+)\s*<([^>]+)>$/);
  if (match) return { name: match[1].trim(), email: match[2].trim() };
  return { name: "Cú Thông Minh", email: fromStr.trim() };
}

/**
 * GET /api/cron/checkout-reminder
 *
 * Emails parents who created an order 1–24 hours ago and have not paid it,
 * with the QR and transfer details for that order. One reminder per user per 7 days,
 * sent only between 08:00 and 21:00 Vietnam time.
 * Trigger HOURLY from the VPS crontab.
 *
 * Security: requires `Authorization: Bearer ${CRON_SECRET}`.
 */
export async function GET(request: NextRequest) {
  const CRON_SECRET = process.env.CRON_SECRET;
  const BREVO_API_KEY = process.env.BREVO_API_KEY;
  const FROM_EMAIL = process.env.BREVO_FROM_EMAIL || "Cú Thông Minh <noreply@cuthongminh.com>";

  if (!CRON_SECRET || request.headers.get("authorization") !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!BREVO_API_KEY) {
    return NextResponse.json({ error: "BREVO_API_KEY not configured" }, { status: 500 });
  }

  const now = new Date();
  if (!isWithinSendHours(now)) {
    return NextResponse.json({ ok: true, skipped: "outside_send_hours" });
  }

  try {
    const remindAfter = new Date(now.getTime() - REMIND_AFTER_MS);
    const windowStart = new Date(now.getTime() - REMIND_WINDOW_MS);

    const candidates = await db
      .select({
        orderId: orders.id,
        userId: orders.userId,
        email: users.email,
        isPro: users.isPro,
        amount: orders.amount,
        cartCode: orders.cartCode,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.userId))
      .where(
        and(
          eq(orders.status, "pending"),
          isNull(orders.remindedAt),
          lte(orders.createdAt, remindAfter),
          gte(orders.createdAt, windowStart),
        ),
      )
      .orderBy(desc(orders.createdAt));

    if (candidates.length === 0) {
      return NextResponse.json({ ok: true, candidates: 0, sent: 0 });
    }

    const userIds = [...new Set(candidates.map((c) => c.userId))];
    const recentPaidSince = new Date(now.getTime() - RECENT_PAID_MS);
    const cooldownSince = new Date(now.getTime() - REMINDER_COOLDOWN_MS);

    const excludedRows = await db
      .select({ userId: orders.userId })
      .from(orders)
      .where(
        and(
          inArray(orders.userId, userIds),
          or(
            and(eq(orders.status, "paid"), gte(orders.createdAt, recentPaidSince)),
            gte(orders.remindedAt, cooldownSince),
          ),
        ),
      );
    const excluded = new Set(excludedRows.map((r) => r.userId));

    const targets = selectReminderTargets(
      candidates.map((c) => ({ ...c, createdAt: c.createdAt ?? now })),
      excluded,
    );

    const sender = parseFromEmail(FROM_EMAIL);
    let sent = 0;
    const errors: string[] = [];

    for (const t of targets) {
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          "api-key": BREVO_API_KEY,
        },
        body: JSON.stringify({
          sender,
          replyTo: { email: SUPPORT_EMAIL },
          to: [{ email: t.email }],
          subject: CHECKOUT_REMINDER_SUBJECT,
          htmlContent: renderCheckoutReminderEmail({ orderId: t.orderId, amount: t.amount, cartCode: t.cartCode }),
          tags: ["checkout_reminder"],
        }),
      });

      if (!response.ok) {
        // Leave remindedAt empty so the next hourly run retries while the order is still in the window
        errors.push(`order ${t.orderId}: ${response.status} ${await response.text()}`);
        continue;
      }

      // Mark every pending order of this user, so their older duplicates do not trigger another email
      await db
        .update(orders)
        .set({ remindedAt: now })
        .where(and(eq(orders.userId, t.userId), eq(orders.status, "pending"), isNull(orders.remindedAt)));
      sent++;
    }

    console.log(
      `Checkout reminder cron: candidates=${candidates.length} targets=${targets.length} sent=${sent} failed=${errors.length}`,
    );

    return NextResponse.json({
      ok: true,
      candidates: candidates.length,
      targets: targets.length,
      sent,
      failed: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Checkout reminder cron error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
