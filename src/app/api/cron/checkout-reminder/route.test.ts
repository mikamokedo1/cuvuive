import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// --- MOCK DRIZZLE ORM DB ---
// select() is called twice: candidates (…orderBy) and excluded users (…where)
const mockCandidates = vi.fn();
const mockExcluded = vi.fn();
let selectCall = 0;
const mockUpdateWhere = vi.fn().mockResolvedValue(undefined);
const mockSet = vi.fn().mockReturnValue({ where: mockUpdateWhere });

vi.mock("@/db", () => ({
  db: {
    select: () => {
      selectCall++;
      if (selectCall === 1) {
        return {
          from: () => ({ innerJoin: () => ({ where: () => ({ orderBy: () => mockCandidates() }) }) }),
        };
      }
      return { from: () => ({ where: () => mockExcluded() }) };
    },
    update: () => ({ set: mockSet }),
  },
}));

import { GET } from "./route";

const req = (auth?: string) =>
  new NextRequest("http://localhost:3000/api/cron/checkout-reminder", {
    headers: auth ? { authorization: auth } : {},
  });

describe("GET /api/cron/checkout-reminder", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    selectCall = 0;
    process.env.CRON_SECRET = "secret";
    process.env.BREVO_API_KEY = "key";
    vi.stubGlobal("fetch", fetchMock);
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-03T12:00:00Z")); // 19:00 in Vietnam
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("rejects requests without the cron secret", async () => {
    expect((await GET(req())).status).toBe(401);
    expect((await GET(req("Bearer wrong"))).status).toBe(401);
  });

  it("rejects every request when CRON_SECRET is not configured", async () => {
    delete process.env.CRON_SECRET;
    expect((await GET(req("Bearer "))).status).toBe(401);
  });

  it("does nothing outside Vietnam send hours", async () => {
    vi.setSystemTime(new Date("2026-12-03T16:00:00Z")); // 23:00 in Vietnam
    const json = await (await GET(req("Bearer secret"))).json();
    expect(json.skipped).toBe("outside_send_hours");
    expect(mockCandidates).not.toHaveBeenCalled();
  });

  it("emails one reminder per user and marks their orders", async () => {
    mockCandidates.mockResolvedValueOnce([
      { orderId: 2, userId: "u1", email: "a@example.com", isPro: false, amount: 299000, cartCode: "SEVQR2", createdAt: new Date("2026-12-03T10:30:00Z") },
      { orderId: 1, userId: "u1", email: "a@example.com", isPro: false, amount: 299000, cartCode: "SEVQR1", createdAt: new Date("2026-12-03T10:00:00Z") },
      { orderId: 3, userId: "u2", email: "b@example.com", isPro: false, amount: 299000, cartCode: "SEVQR3", createdAt: new Date("2026-12-03T09:00:00Z") },
    ]);
    mockExcluded.mockResolvedValueOnce([{ userId: "u2" }]); // u2 paid recently
    fetchMock.mockResolvedValue(new Response("{}", { status: 201 }));

    const json = await (await GET(req("Bearer secret"))).json();

    expect(json.sent).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.to).toEqual([{ email: "a@example.com" }]);
    expect(body.htmlContent).toContain("SEVQR2");
    expect(mockSet).toHaveBeenCalledTimes(1);
  });

  it("does not mark the order when Brevo rejects the email", async () => {
    mockCandidates.mockResolvedValueOnce([
      { orderId: 2, userId: "u1", email: "a@example.com", isPro: false, amount: 299000, cartCode: "SEVQR2", createdAt: new Date("2026-12-03T10:30:00Z") },
    ]);
    mockExcluded.mockResolvedValueOnce([]);
    fetchMock.mockResolvedValue(new Response("bad", { status: 400 }));

    const json = await (await GET(req("Bearer secret"))).json();

    expect(json.sent).toBe(0);
    expect(json.failed).toBe(1);
    expect(mockSet).not.toHaveBeenCalled();
  });
});
