import fs from "fs";
import path from "path";
import crypto from "crypto";
import matter from "gray-matter";
import { fileURLToPath } from "url";

// ============================================================
// gsc-opportunities.ts
// Tìm cơ hội SEO từ Google Search Console cho quy trình viết blog hàng tuần.
//
//   npx tsx scripts/gsc-opportunities.ts             # 90 ngày, so sánh 28 ngày
//   npx tsx scripts/gsc-opportunities.ts --days 60
//
// Xuất ra:
//   ../marketing/seo-opportunities/YYYY-MM-DD.md   (đọc bởi người + skill daily-blog-posting)
//   ../marketing/seo-opportunities/YYYY-MM-DD.json
// ============================================================

const __dirname2 = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname2, "..");
const SERVICE_ACCOUNT_PATH = path.join(ROOT, "config", "google-service-account.json");
const BLOG_DIR = path.join(ROOT, "content", "blogs");
const OUT_DIR = path.join(ROOT, "..", "marketing", "seo-opportunities");
const SITE = "https://cuthongminh.com";
const PROPERTY_VARIANTS = ["sc-domain:cuthongminh.com", "https://cuthongminh.com/"];
const BRAND = /c[uú]\s*th[oô]ng\s*minh|cuthongminh/i;

// ---------------- auth ----------------
const b64url = (d: string | Buffer) =>
  Buffer.from(d).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function getAccessToken(): Promise<string> {
  const sa = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, "utf-8"));
  const now = Math.floor(Date.now() / 1000);
  const input = `${b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  )}`;
  const sig = b64url(crypto.createSign("RSA-SHA256").update(input).sign(sa.private_key));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${input}.${sig}`,
    }),
  });
  const json = await res.json();
  if (!json.access_token) throw new Error(`Token error: ${JSON.stringify(json)}`);
  return json.access_token;
}

// ---------------- GSC query ----------------
type Row = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };

async function query(
  token: string,
  property: string,
  startDate: string,
  endDate: string,
  dimensions: string[],
): Promise<Row[]> {
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`;
  const all: Row[] = [];
  for (let startRow = 0; ; startRow += 25000) {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ startDate, endDate, dimensions, rowLimit: 25000, startRow, dataState: "final" }),
    });
    const json = await res.json();
    if (json.error) throw new Error(json.error.message);
    const rows: Row[] = json.rows || [];
    all.push(...rows);
    if (rows.length < 25000) break;
  }
  return all;
}

async function detectProperty(token: string, start: string, end: string): Promise<string> {
  for (const p of PROPERTY_VARIANTS) {
    try {
      await query(token, p, end, end, ["date"]);
      return p;
    } catch {
      /* try next */
    }
  }
  throw new Error("Service account không có quyền đọc property cuthongminh.com trên GSC");
}

// ---------------- helpers ----------------
const fmtDate = (d: Date) => d.toISOString().slice(0, 10);
function range(days: number, offsetDays = 0) {
  const end = new Date();
  end.setDate(end.getDate() - 3 - offsetDays); // GSC trễ ~2-3 ngày
  const start = new Date(end);
  start.setDate(start.getDate() - days + 1);
  return { start: fmtDate(start), end: fmtDate(end) };
}
const shortUrl = (u: string) => u.replace(SITE, "") || "/";
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const pos = (n: number) => n.toFixed(1);

function mergeRows(rows: Row[]): Row[] {
  const m = new Map<string, Row & { pw: number }>();
  for (const r of rows) {
    const keys = r.keys.map((k) => (k.startsWith("http") ? k.split("#")[0] : k));
    const id = keys.join("\u0000");
    const a = m.get(id);
    if (!a) {
      m.set(id, { ...r, keys, pw: r.position * r.impressions });
    } else {
      a.clicks += r.clicks;
      a.impressions += r.impressions;
      // vị trí của anchor gần như trùng trang gốc → lấy vị trí tốt nhất thay vì cộng dồn
      a.pw = Math.min(a.pw / Math.max(a.impressions - r.impressions, 1), r.position) * a.impressions;
    }
  }
  return [...m.values()].map(({ pw, ...r }) => ({ ...r, position: pw / Math.max(r.impressions, 1), ctr: r.clicks / Math.max(r.impressions, 1) }));
}

// CTR kỳ vọng theo vị trí (đường cong tham khảo, khá bảo thủ)
function expectedCtr(p: number): number {
  const curve = [0.28, 0.15, 0.1, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018];
  if (p < 1) return curve[0];
  if (p > 10) return 0.01;
  return curve[Math.round(p) - 1];
}

type PageType = "blog" | "game" | "group" | "age" | "tool" | "home" | "other";
function pageType(u: string): PageType {
  const s = shortUrl(u);
  if (s === "/") return "home";
  if (s.startsWith("/blogs/") && !s.startsWith("/blogs/tag/")) return "blog";
  if (s.startsWith("/games/")) return "game";
  if (s.startsWith("/do-tuoi/")) return "age";
  if (s.startsWith("/cong-cu")) return "tool";
  if (/^\/tro-choi-/.test(s)) return "group";
  return "other";
}

function loadBlogs() {
  const map = new Map<string, { title: string; date: string; dateModified?: string }>();
  for (const f of fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith(".mdx"))) {
    const { data } = matter(fs.readFileSync(path.join(BLOG_DIR, f), "utf-8"));
    map.set(f.replace(/\.mdx$/, ""), {
      title: String(data.title ?? ""),
      date: String(data.date ?? ""),
      dateModified: data.dateModified ? String(data.dateModified) : undefined,
    });
  }
  return map;
}

// ---------------- main ----------------
async function main() {
  const args = process.argv.slice(2);
  const di = args.indexOf("--days");
  const days = di !== -1 ? parseInt(args[di + 1], 10) : 90;

  const token = await getAccessToken();
  const main = range(days);
  const property = await detectProperty(token, main.start, main.end);
  const cur28 = range(28);
  const prev28 = range(28, 28);

  console.log(`Property: ${property}`);
  console.log(`Khoảng chính: ${main.start} → ${main.end} (${days} ngày)`);

  const [qpRaw, pagesCurRaw, pagesPrevRaw, pagesMainRaw] = await Promise.all([
    query(token, property, main.start, main.end, ["query", "page"]),
    query(token, property, cur28.start, cur28.end, ["page"]),
    query(token, property, prev28.start, prev28.end, ["page"]),
    query(token, property, main.start, main.end, ["page"]),
  ]);
  // GSC tách link nhảy mục (#anchor) thành URL riêng → gộp về URL gốc
  const qp = mergeRows(qpRaw);
  const pagesCur = mergeRows(pagesCurRaw);
  const pagesPrev = mergeRows(pagesPrevRaw);
  const pagesMain = mergeRows(pagesMainRaw);
  console.log(`Đã lấy ${qp.length} dòng query×page`);

  const blogs = loadBlogs();

  // Gộp theo query
  type QAgg = {
    query: string;
    clicks: number;
    impressions: number;
    posWeighted: number;
    pages: { page: string; clicks: number; impressions: number; position: number }[];
  };
  const byQuery = new Map<string, QAgg>();
  for (const r of qp) {
    const [q, page] = r.keys;
    const a = byQuery.get(q) ?? { query: q, clicks: 0, impressions: 0, posWeighted: 0, pages: [] };
    a.clicks += r.clicks;
    a.impressions += r.impressions;
    a.posWeighted += r.position * r.impressions;
    a.pages.push({ page, clicks: r.clicks, impressions: r.impressions, position: r.position });
    byQuery.set(q, a);
  }
  const queries = [...byQuery.values()]
    .filter((q) => !BRAND.test(q.query))
    .map((q) => {
      q.pages.sort((a, b) => b.impressions - a.impressions);
      return { ...q, position: q.posWeighted / q.impressions, top: q.pages[0] };
    });

  // 1. Striking distance: vị trí 8–20, đủ lượt hiển thị
  const striking = queries
    .filter((q) => q.position >= 8 && q.position <= 20 && q.impressions >= 30)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 40);

  // 2. Đã ở top nhưng CTR thấp → sửa title/meta
  const lowCtr = queries
    .filter((q) => q.position <= 6 && q.impressions >= 80)
    .map((q) => ({ ...q, ctr: q.clicks / q.impressions, exp: expectedCtr(q.position) }))
    .filter((q) => q.ctr < q.exp * 0.5)
    .sort((a, b) => b.impressions * (b.exp - b.ctr) - a.impressions * (a.exp - a.ctr))
    .slice(0, 25);

  // 3. Ăn thịt từ khoá: ≥2 trang cùng có ≥20% lượt hiển thị
  const cannibal = queries
    .filter((q) => q.impressions >= 50)
    .map((q) => ({ ...q, rivals: q.pages.filter((p) => p.impressions >= q.impressions * 0.2) }))
    .filter((q) => q.rivals.length >= 2)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 15);

  // 4. Trang giảm click (28 ngày gần nhất vs 28 ngày trước)
  const prevMap = new Map(pagesPrev.map((r) => [r.keys[0], r]));
  const decaying = pagesCur
    .map((r) => ({ page: r.keys[0], cur: r.clicks, prev: prevMap.get(r.keys[0])?.clicks ?? 0 }))
    .concat(
      pagesPrev
        .filter((r) => !pagesCur.some((c) => c.keys[0] === r.keys[0]))
        .map((r) => ({ page: r.keys[0], cur: 0, prev: r.clicks })),
    )
    .filter((p) => p.prev >= 15 && p.cur < p.prev * 0.7)
    .sort((a, b) => b.prev - b.cur - (a.prev - a.cur))
    .slice(0, 15);

  // 5. Ứng viên bài viết MỚI: query thông tin, đang xếp hạng bằng trang không phải blog, vị trí > 10
  const INFO = /(cách|làm sao|như thế nào|là gì|bao nhiêu|mấy tuổi|tại sao|có nên|dạy|bài tập|mẹo|lưu ý|dấu hiệu|phương pháp)/i;
  const newTopics = queries
    .filter((q) => q.position > 10 && q.impressions >= 20 && pageType(q.top.page) !== "blog" && INFO.test(q.query))
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 25);

  // 5b. Nhu cầu chưa được đáp ứng: có lượt hiển thị nhưng xếp hạng kém (vị trí > 20)
  const weakDemand = queries
    .filter((q) => q.position > 20 && q.impressions >= 15)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 40);

  // 6. Bài blog có tiềm năng nâng cấp: tổng hợp theo trang blog
  const blogAgg = new Map<string, { page: string; impressions: number; clicks: number; queries: number; striking: number }>();
  for (const q of queries) {
    for (const p of q.pages) {
      if (pageType(p.page) !== "blog") continue;
      const b = blogAgg.get(p.page) ?? { page: p.page, impressions: 0, clicks: 0, queries: 0, striking: 0 };
      b.impressions += p.impressions;
      b.clicks += p.clicks;
      b.queries += 1;
      if (p.position >= 8 && p.position <= 20) b.striking += p.impressions;
      blogAgg.set(p.page, b);
    }
  }
  const upgradeBlogs = [...blogAgg.values()]
    .map((b) => {
      const slug = shortUrl(b.page).replace("/blogs/", "");
      return { ...b, slug, meta: blogs.get(slug) };
    })
    .sort((a, b) => b.striking - a.striking)
    .slice(0, 15);

  // Blog gần như vô hình (dữ liệu theo trang, không bị ẩn truy vấn)
  const blogImpr = new Map(
    pagesMain.filter((r) => pageType(r.keys[0]) === "blog").map((r) => [shortUrl(r.keys[0]).replace("/blogs/", ""), r]),
  );
  const invisibleBlogs = [...blogs.entries()]
    .map(([s, m]) => ({ slug: s, ...m, impressions: blogImpr.get(s)?.impressions ?? 0, clicks: blogImpr.get(s)?.clicks ?? 0 }))
    .filter((b) => b.impressions < 100)
    .sort((a, b) => a.impressions - b.impressions);

  // Tổng quan
  const tot = qp.reduce((s, r) => ({ c: s.c + r.clicks, i: s.i + r.impressions }), { c: 0, i: 0 });
  const byType = new Map<PageType, { c: number; i: number }>();
  for (const r of pagesCur) {
    const t = pageType(r.keys[0]);
    const v = byType.get(t) ?? { c: 0, i: 0 };
    byType.set(t, { c: v.c + r.clicks, i: v.i + r.impressions });
  }

  // ---------------- markdown ----------------
  const today = fmtDate(new Date());
  const L: string[] = [];
  L.push(`# Cơ hội SEO — ${today}`, "");
  L.push(`Nguồn: Google Search Console (${property}), ${main.start} → ${main.end}. Đã loại từ khoá thương hiệu.`, "");
  L.push(`> Lưu ý: GSC ẩn các truy vấn quá ít người tìm (anonymized), nên tổng ở bảng query×page nhỏ hơn tổng thật.`, "");
  L.push("## Tổng quan", "");
  L.push(`- ${days} ngày: **${tot.c.toLocaleString()} click**, **${tot.i.toLocaleString()} lượt hiển thị** (theo query×page)`);
  L.push(`- ${queries.length.toLocaleString()} truy vấn không chứa thương hiệu`, "");
  L.push("Click 28 ngày gần nhất theo loại trang:", "");
  L.push("| Loại trang | Click | Hiển thị |", "|---|---:|---:|");
  for (const [t, v] of [...byType.entries()].sort((a, b) => b[1].c - a[1].c))
    L.push(`| ${t} | ${v.c.toLocaleString()} | ${v.i.toLocaleString()} |`);
  L.push("");

  L.push("## 1. Bài blog nên nâng cấp trước", "");
  L.push("Xếp theo lượt hiển thị đang ở vị trí 8–20 (đẩy lên top 5 là tăng click rõ nhất).", "");
  L.push("| Bài | Hiển thị | Click | Hiển thị ở vị trí 8–20 | Số truy vấn | Ngày đăng / sửa |", "|---|---:|---:|---:|---:|---|");
  for (const b of upgradeBlogs)
    L.push(
      `| \`${b.slug}\` | ${b.impressions} | ${b.clicks} | ${b.striking} | ${b.queries} | ${b.meta?.date ?? "?"}${b.meta?.dateModified ? " / " + b.meta.dateModified : ""} |`,
    );
  L.push("");

  L.push("## 2. Từ khoá sắp lên top (vị trí 8–20)", "");
  L.push("| Truy vấn | Hiển thị | Click | Vị trí | Trang đang xếp hạng | Loại |", "|---|---:|---:|---:|---|---|");
  for (const q of striking)
    L.push(`| ${q.query} | ${q.impressions} | ${q.clicks} | ${pos(q.position)} | ${shortUrl(q.top.page)} | ${pageType(q.top.page)} |`);
  L.push("");

  L.push("## 3. Ứng viên bài viết MỚI", "");
  L.push("Truy vấn dạng hỏi/hướng dẫn, đang xếp hạng bằng trang không phải blog và còn ngoài top 10 → nên có bài riêng.", "");
  L.push("| Truy vấn | Hiển thị | Vị trí | Trang đang xếp hạng |", "|---|---:|---:|---|");
  for (const q of newTopics) L.push(`| ${q.query} | ${q.impressions} | ${pos(q.position)} | ${shortUrl(q.top.page)} |`);
  if (newTopics.length === 0) L.push("| _(không có)_ | | | |");
  L.push("");

  L.push("## 3b. Nhu cầu chưa đáp ứng (vị trí > 20)", "");
  L.push("Người dùng có tìm và Google có thử site, nhưng chưa có trang phù hợp → ứng viên bài mới (kiểm tra trùng chủ đề trước).", "");
  L.push("| Truy vấn | Hiển thị | Vị trí | Trang đang xếp hạng |", "|---|---:|---:|---|");
  for (const q of weakDemand) L.push(`| ${q.query} | ${q.impressions} | ${pos(q.position)} | ${shortUrl(q.top.page)} |`);
  if (weakDemand.length === 0) L.push("| _(không có)_ | | | |");
  L.push("");

  L.push("## 4. Top nhưng CTR thấp → viết lại title/meta", "");
  L.push("| Truy vấn | Hiển thị | CTR | CTR kỳ vọng | Vị trí | Trang |", "|---|---:|---:|---:|---:|---|");
  for (const q of lowCtr)
    L.push(`| ${q.query} | ${q.impressions} | ${pct(q.ctr)} | ~${pct(q.exp)} | ${pos(q.position)} | ${shortUrl(q.top.page)} |`);
  L.push("");

  L.push("## 5. Trang giảm click (28 ngày gần nhất so với 28 ngày trước)", "");
  L.push("| Trang | Trước | Nay | Thay đổi |", "|---|---:|---:|---:|");
  for (const d of decaying) L.push(`| ${shortUrl(d.page)} | ${d.prev} | ${d.cur} | ${pct((d.cur - d.prev) / d.prev)} |`);
  if (decaying.length === 0) L.push("| _(không có)_ | | | |");
  L.push("");

  L.push("## 6. Nhiều trang tranh cùng một từ khoá", "");
  L.push("Cân nhắc gộp bài, hoặc đổi trọng tâm để mỗi trang nhắm một ý định tìm kiếm.", "");
  for (const c of cannibal)
    L.push(`- **${c.query}** (${c.impressions} hiển thị): ${c.rivals.map((r) => `${shortUrl(r.page)} (vị trí ${pos(r.position)})`).join(", ")}`);
  if (cannibal.length === 0) L.push("_(không có)_");
  L.push("");

  L.push(`## 7. Bài blog gần như vô hình: dưới 100 lượt hiển thị trong ${days} ngày (${invisibleBlogs.length}/${blogs.size})`, "");
  L.push("Gộp vào bài mạnh cùng chủ đề (301), viết lại theo từ khoá có người tìm, hoặc bỏ.", "");
  L.push("| Bài | Hiển thị | Click | Ngày đăng |", "|---|---:|---:|---|");
  for (const b of invisibleBlogs) L.push(`| \`${b.slug}\` | ${b.impressions} | ${b.clicks} | ${b.date} |`);
  L.push("");

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const mdPath = path.join(OUT_DIR, `${today}.md`);
  fs.writeFileSync(mdPath, L.join("\n"), "utf-8");
  fs.writeFileSync(
    path.join(OUT_DIR, `${today}.json`),
    JSON.stringify(
      { generatedAt: new Date().toISOString(), property, period: main, upgradeBlogs, striking, newTopics, weakDemand, lowCtr, decaying, cannibal, invisibleBlogs },
      null,
      2,
    ),
    "utf-8",
  );
  console.log(`Đã ghi: ${mdPath}`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
