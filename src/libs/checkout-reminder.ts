// Abandoned-checkout reminder rules, kept free of I/O so they can be unit tested.

const HOUR_MS = 60 * 60 * 1000;

/** Wait this long after an order is created before reminding (most payers pay within 2 minutes). */
export const REMIND_AFTER_MS = 1 * HOUR_MS;
/** Orders older than this are not reminded any more. */
export const REMIND_WINDOW_MS = 24 * HOUR_MS;
/** A user who paid within this span is skipped (covers transfers the webhook missed but an admin activated). */
export const RECENT_PAID_MS = 48 * HOUR_MS;
/** At most one reminder per user within this span. */
export const REMINDER_COOLDOWN_MS = 7 * 24 * HOUR_MS;
/** Upper bound of emails per run, well inside the Brevo free plan's 300/day. */
export const MAX_REMINDERS_PER_RUN = 50;

/** Reminders go out only between these Vietnam hours: [start, end). */
export const SEND_START_HOUR_VN = 8;
export const SEND_END_HOUR_VN = 21;

export interface ReminderCandidate {
  orderId: number;
  userId: string;
  email: string;
  isPro: boolean | null;
  amount: number;
  cartCode: string;
  createdAt: Date;
}

export function vietnamHour(date: Date = new Date()): number {
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "numeric",
    hourCycle: "h23",
  }).format(date);
  return Number(hour);
}

export function isWithinSendHours(date: Date = new Date()): boolean {
  const h = vietnamHour(date);
  return h >= SEND_START_HOUR_VN && h < SEND_END_HOUR_VN;
}

/**
 * Picks one order per user to remind about: the user's latest pending order.
 * Skips Premium users and users listed in `excludedUserIds` (recently paid or already reminded).
 */
export function selectReminderTargets(
  candidates: ReminderCandidate[],
  excludedUserIds: Set<string>,
  limit: number = MAX_REMINDERS_PER_RUN,
): ReminderCandidate[] {
  const latestByUser = new Map<string, ReminderCandidate>();
  for (const c of candidates) {
    if (c.isPro || excludedUserIds.has(c.userId)) continue;
    const current = latestByUser.get(c.userId);
    if (!current || c.createdAt > current.createdAt) latestByUser.set(c.userId, c);
  }
  return [...latestByUser.values()]
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .slice(0, limit);
}
