import { getAllPosts } from "@/libs/blog";
import { AGE_GROUPS, type AgeGroupType } from "@/libs/constants/ages";
import { COMPANY } from "@/libs/constants/company";
import { COURSES } from "@/libs/constants/courses";
import { GAME_SEO } from "@/libs/constants/game-seo";
import { GROUP_DESCRIPTIONS, GROUPS, type GameGroupType } from "@/libs/constants/groups";
import { PREMIUM_LIST_PRICE, PREMIUM_PLAN_CODE, PREMIUM_PRICE } from "@/libs/constants/pricing";
import { getGameLabel, getRoadmapGameIds, ROADMAPS } from "@/libs/constants/roadmaps";

export const SITE_URL = COMPANY.WEBSITE;

export interface AgentSearchDoc {
  id: string;
  url: string;
  title: string;
  summary: string;
  body: string;
  category: string;
  kind: "page" | "game" | "group" | "age" | "roadmap" | "blog";
  tags: string[];
  updatedDate?: string;
  normTitle: string;
  normSummary: string;
  normTags: string;
  normBody: string;
  normUrl: string;
}

export interface AgentSearchResult {
  doc: AgentSearchDoc;
  score: number;
  snippet: string;
}

export interface PublicGameSummary {
  id: string;
  title: string;
  description: string;
  url: string;
  subjectId: GameGroupType;
  subjectTitle: string;
  ageGroups: AgeGroupType[];
  totalGroups: number;
  totalLessons: number;
  freeLessons: number;
  features: string[];
}

export const TOTAL_GAMES = COURSES.length;
export const TOTAL_LESSONS = COURSES.reduce(
  (sum, course) => sum + course.groups.reduce((gSum, group) => gSum + group.lessons.length, 0),
  0,
);

const INDEX_TTL_MS = 5 * 60 * 1000;
let cachedSearchIndex: { docs: AgentSearchDoc[]; builtAt: number } | null = null;

export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_`~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function makeDoc(
  input: Omit<AgentSearchDoc, "normTitle" | "normSummary" | "normTags" | "normBody" | "normUrl">,
): AgentSearchDoc {
  return {
    ...input,
    normTitle: normalizeSearchText(input.title),
    normSummary: normalizeSearchText(input.summary),
    normTags: normalizeSearchText([input.category, ...input.tags].join(" ")),
    normBody: normalizeSearchText(input.body),
    normUrl: normalizeSearchText(input.url.replace(/^https?:\/\/[^/]+/, "")),
  };
}

export function getPublicGames(filters?: { age?: string; subject?: string; limit?: number }): PublicGameSummary[] {
  const ageFilter = filters?.age ? normalizeSearchText(filters.age) : "";
  const subjectFilter = filters?.subject ? normalizeSearchText(filters.subject) : "";

  const groupMap = new Map(GROUPS.map((g) => [g.id, g]));

  const games: PublicGameSummary[] = COURSES.map((course) => {
    const seo = GAME_SEO[course.id];
    const group = groupMap.get(course.type);
    const matchingAges = AGE_GROUPS.filter((a) => a.gameIds.includes(course.id)).map((a) => a.id);
    const totalLessons = course.groups.reduce((sum, g) => sum + g.lessons.length, 0);
    const freeLessons = course.groups.reduce(
      (sum, g) => sum + g.lessons.filter((l) => Boolean(l.isFree)).length,
      0,
    );

    return {
      id: course.id,
      title: course.title,
      description: seo?.description || course.description,
      url: `${SITE_URL}/games/${course.id}`,
      subjectId: course.type,
      subjectTitle: group?.title || course.type,
      ageGroups: matchingAges,
      totalGroups: course.groups.length,
      totalLessons,
      freeLessons,
      features: seo?.seoFeatures ?? [],
    };
  });

  const filtered = games.filter((game) => {
    if (ageFilter) {
      const ageMatched =
        game.ageGroups.some((a) => normalizeSearchText(a) === ageFilter || normalizeSearchText(a).includes(ageFilter)) ||
        (ageFilter === "3" && game.ageGroups.includes("3-tuoi")) ||
        (ageFilter === "4" && game.ageGroups.includes("4-tuoi")) ||
        (ageFilter === "5" && game.ageGroups.includes("5-tuoi")) ||
        (["6", "7", "8"].includes(ageFilter) && game.ageGroups.includes("6-8-tuoi"));
      if (!ageMatched) return false;
    }

    if (subjectFilter) {
      const subjectMatched =
        normalizeSearchText(game.subjectId) === subjectFilter ||
        normalizeSearchText(game.subjectTitle).includes(subjectFilter);
      if (!subjectMatched) return false;
    }

    return true;
  });

  if (filters?.limit && filters.limit > 0) {
    return filtered.slice(0, filters.limit);
  }
  return filtered;
}

export function getPublicRoadmaps(slug?: string) {
  const list = slug
    ? ROADMAPS.filter((r) => r.slug === slug || r.id === slug || normalizeSearchText(r.title).includes(normalizeSearchText(slug)))
    : ROADMAPS;

  return list.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    description: r.description,
    ageRange: r.ageRange,
    educationalLevel: r.educationalLevel,
    url: `${SITE_URL}/lo-trinh/${r.slug}`,
    totalGames: getRoadmapGameIds(r).length,
    stages: r.stages.map((s) => ({
      number: s.number,
      title: s.title,
      subtitle: s.subtitle,
      categories: s.categories.map((c) => ({
        title: c.title,
        games: c.games.map((gm) => ({
          id: gm.gameId,
          label: getGameLabel(gm),
          url: `${SITE_URL}/games/${gm.gameId}`,
        })),
      })),
    })),
  }));
}

export function getPublicPricing() {
  return {
    currency: "VND",
    upgradeUrl: `${SITE_URL}/upgrade`,
    paymentMethods: ["Chuyển khoản ngân hàng nội địa (VietQR, xác nhận tự động, không tự động gia hạn)"],
    plans: [
      {
        code: "free",
        name: "Tài khoản Miễn phí",
        price: 0,
        billing: "Miễn phí vĩnh viễn",
        highlights: [
          "Trải nghiệm nhóm bài học đầu tiên của các trò chơi giáo dục",
          "An toàn 100%, không quảng cáo",
          "Theo dõi tiến độ học tập cơ bản",
        ],
      },
      {
        code: PREMIUM_PLAN_CODE,
        name: "Premium Trọn Đời",
        price: PREMIUM_PRICE,
        listPrice: PREMIUM_LIST_PRICE,
        priceFormatted: `${PREMIUM_PRICE.toLocaleString("vi-VN")}đ`,
        listPriceFormatted: `${PREMIUM_LIST_PRICE.toLocaleString("vi-VN")}đ`,
        billing: "Thanh toán 1 lần, dùng trọn đời (đã bao gồm thuế GTGT, không gia hạn)",
        highlights: [
          `Mở khóa toàn bộ ${TOTAL_GAMES} trò chơi và ${TOTAL_LESSONS} bài học tương tác`,
          "AI Cú nói chuyện và luyện phát âm cùng bé",
          "Lộ trình Tiền Lớp 1 bám sát Bộ chuẩn phát triển trẻ em 5 tuổi (QĐ 4222/2024)",
          "Biểu đồ theo dõi tiến độ chi tiết + Radar kỹ năng cho phụ huynh",
          "Bảng xếp hạng, trò chơi sáng tạo (Vẽ, Đàn Piano) và dùng trên mọi thiết bị",
          "An toàn 100%, không quảng cáo",
        ],
      },
    ],
    company: {
      legalName: COMPANY.LEGAL_NAME,
      taxCode: COMPANY.TAX_CODE,
      hotline: COMPANY.HOTLINE_DISPLAY,
      email: COMPANY.SUPPORT_EMAIL,
      website: COMPANY.WEBSITE,
    },
  };
}

const CORE_PAGES: Array<
  Omit<AgentSearchDoc, "normTitle" | "normSummary" | "normTags" | "normBody" | "normUrl">
> = [
  {
    id: "page:home",
    url: `${SITE_URL}/`,
    title: "Cú Thông Minh — Trò Chơi Giáo Dục Tương Tác Cho Bé 3-8 Tuổi",
    summary: `Nền tảng giáo dục sớm tương tác cho trẻ em Việt Nam 3-8 tuổi với ${TOTAL_GAMES} trò chơi (${TOTAL_LESSONS} bài học): Toán, Tiếng Việt, Tiếng Anh, Tư duy logic, Khoa học, Kỹ năng sống, Mỹ thuật, Âm nhạc và AI Cú nói chuyện. An toàn 100%, không quảng cáo.`,
    body: `Cú Thông Minh hoạt động trên mọi thiết bị (Web PWA điện thoại, máy tính bảng, máy tính), được phát triển bởi ${COMPANY.LEGAL_NAME} (MST ${COMPANY.TAX_CODE}). Hỗ trợ học miễn phí và gói Premium Trọn Đời chỉ ${PREMIUM_PRICE.toLocaleString("vi-VN")}đ thanh toán 1 lần dùng mãi mãi.`,
    category: "Trang chủ",
    kind: "page",
    tags: ["cú thông minh", "trò chơi giáo dục", "học mà chơi", "trẻ 3-8 tuổi", "mầm non", "tiền tiểu học"],
  },
  {
    id: "page:games",
    url: `${SITE_URL}/games`,
    title: `Tất Cả ${TOTAL_GAMES} Trò Chơi Giáo Dục Cho Bé 3-8 Tuổi`,
    summary: `Kho ${TOTAL_GAMES} trò chơi giáo dục tương tác chia thành 9 chuyên mục: Toán học, Ngôn ngữ Tiếng Việt, Tiếng Anh, Tư duy logic, Khoa học, Kỹ năng sống, Địa lý tự nhiên, Mỹ thuật và Âm nhạc.`,
    body: "Mỗi trò chơi được chia theo nhóm bài học từ dễ đến khó, có âm thanh tiếng Việt chuẩn, minh họa sinh động và theo dõi sao/tiến độ học tập cho phụ huynh.",
    category: "Kho trò chơi",
    kind: "page",
    tags: ["tất cả trò chơi", "danh sách game", "học toán", "học chữ cái", "học tiếng anh"],
  },
  {
    id: "page:roadmaps",
    url: `${SITE_URL}/lo-trinh`,
    title: "Lộ Trình Học Tập Cho Bé 3-8 Tuổi (Bé Khám Phá, Tiền Lớp 1, Tiểu Học Vui)",
    summary:
      "3 lộ trình học bài bản theo độ tuổi: Bé Khám Phá (3-4 tuổi), Tiền Lớp 1 (5-6 tuổi bám sát QĐ 4222/2024) và Tiểu Học Vui (7-8+ tuổi).",
    body: "Giúp phụ huynh biết chính xác con cần học gì ở từng giai đoạn, tránh học lan man, kết hợp đầy đủ Toán, Tiếng Việt, Tiếng Anh, Kỹ năng sống và Tư duy logic.",
    category: "Lộ trình học tập",
    kind: "page",
    tags: ["lộ trình học tập", "tiền lớp 1", "bé khám phá", "tiểu học vui", "qđ 4222"],
  },
  {
    id: "page:upgrade",
    url: `${SITE_URL}/upgrade`,
    title: `Bảng Giá & Nâng Cấp Premium Trọn Đời (${PREMIUM_PRICE.toLocaleString("vi-VN")}đ) — Cú Thông Minh`,
    summary: `Nâng cấp Premium Trọn Đời trả 1 lần ${PREMIUM_PRICE.toLocaleString("vi-VN")}đ (giá gốc ${PREMIUM_LIST_PRICE.toLocaleString("vi-VN")}đ), không gia hạn: mở khóa toàn bộ ${TOTAL_GAMES} trò chơi, ${TOTAL_LESSONS} bài học, AI Cú nói chuyện, lộ trình Tiền Lớp 1 và biểu đồ phụ huynh.`,
    body: "Thanh toán tự động qua chuyển khoản ngân hàng nội địa (VietQR), kích hoạt trong vài phút. Dùng không giới hạn số thiết bị, không mất dữ liệu học tập cũ.",
    category: "Bảng giá & Gói Premium",
    kind: "page",
    tags: ["bảng giá", "pricing", "premium trọn đời", "nâng cấp", "299k", "thanh toán"],
  },
  {
    id: "page:tools",
    url: `${SITE_URL}/cong-cu`,
    title: "Công Cụ Miễn Phí Cho Phụ Huynh (Chiều Cao Cân Nặng WHO & Tên Tiếng Anh Cho Bé)",
    summary:
      "Bộ công cụ trực tuyến miễn phí cho cha mẹ Việt: Tra cứu bảng chiều cao cân nặng chuẩn WHO theo tháng tuổi (/cong-cu/chieu-cao-can-nang) và Gợi ý tên tiếng Anh hay cho bé trai, bé gái (/cong-cu/ten-tieng-anh-cho-be).",
    body: "Hoàn toàn miễn phí, không cần đăng nhập, trả kết quả và đánh giá trực quan ngay lập tức.",
    category: "Công cụ phụ huynh",
    kind: "page",
    tags: ["công cụ", "chiều cao cân nặng who", "tên tiếng anh cho bé", "miễn phí"],
  },
  {
    id: "page:tool-bmi",
    url: `${SITE_URL}/cong-cu/chieu-cao-can-nang`,
    title: "Công Cụ Tra Cứu Chiều Cao Cân Nặng Chuẩn WHO Cho Trẻ Em",
    summary:
      "Kiểm tra nhanh chỉ số chiều cao, cân nặng và thể trạng của bé trai/bé gái từ 0-10 tuổi theo bảng chuẩn WHO mới nhất.",
    body: "Giúp phụ huynh đánh giá bé đang phát triển chuẩn, thiếu cân, suy dinh dưỡng hay thừa cân để điều chỉnh dinh dưỡng và vận động kịp thời.",
    category: "Công cụ phụ huynh",
    kind: "page",
    tags: ["chiều cao cân nặng", "who", "dinh dưỡng trẻ em", "công cụ"],
  },
  {
    id: "page:tool-english-name",
    url: `${SITE_URL}/cong-cu/ten-tieng-anh-cho-be`,
    title: "Công Cụ Gợi Ý Tên Tiếng Anh Hay & Ý Nghĩa Cho Bé Trai, Bé Gái",
    summary:
      "Gợi ý tên tiếng Anh hay, dễ đọc và mang ý nghĩa tốt đẹp cho bé trai, bé gái theo tính cách, chữ cái đầu hoặc tên tiếng Việt.",
    body: "Công cụ miễn phí kèm phiên âm, ý nghĩa và gợi ý phù hợp khi bé học tiếng Anh trên lớp hoặc giao tiếp với AI Cú.",
    category: "Công cụ phụ huynh",
    kind: "page",
    tags: ["tên tiếng anh cho bé", "đặt tên cho bé", "bé trai", "bé gái"],
  },
  {
    id: "page:blogs",
    url: `${SITE_URL}/blogs`,
    title: "Blog Giáo Dục Sớm & Cẩm Nang Nuôi Dạy Con 3-8 Tuổi",
    summary:
      "Kho gần 100 bài viết thực tiễn về giáo dục sớm, Montessori tại nhà, dạy bé học toán, ghép vần, chuẩn bị vào lớp 1, phát triển tư duy và kỹ năng sống cho trẻ mầm non – tiểu học.",
    body: "Nội dung được biên tập và kiểm duyệt sư phạm theo chính sách biên tập (/editorial-policy).",
    category: "Blog phụ huynh",
    kind: "page",
    tags: ["blog", "giáo dục sớm", "nuôi dạy con", "montessori", "tiền tiểu học"],
  },
  {
    id: "page:about",
    url: `${SITE_URL}/about-us`,
    title: "Về Cú Thông Minh — CÔNG TY TNHH DRUNK CODE & Chính Sách Biên Tập",
    summary: `Câu chuyện, sứ mệnh và thông tin pháp lý của Cú Thông Minh do ${COMPANY.LEGAL_NAME} (MST ${COMPANY.TAX_CODE}) phát triển. Hỗ trợ: ${COMPANY.HOTLINE_DISPLAY}, ${COMPANY.SUPPORT_EMAIL}.`,
    body: "Cam kết 100% không quảng cáo, bảo vệ quyền riêng tư trẻ em (/privacy), minh bạch chính sách giao dịch (/chinh-sach-giao-dich), chính sách giá (/chinh-sach-gia), thanh toán (/chinh-sach-thanh-toan), hoàn tiền (/cham-dut-va-hoan-tien) và khiếu nại (/giai-quyet-khieu-nai).",
    category: "Giới thiệu & Chính sách",
    kind: "page",
    tags: ["về chúng tôi", "drunk code", "liên hệ", "chính sách", "bảo mật", "hoàn tiền"],
  },
];

async function buildSearchIndex(): Promise<AgentSearchDoc[]> {
  const docs: AgentSearchDoc[] = CORE_PAGES.map(makeDoc);

  // Chuyên mục trò chơi
  for (const group of GROUPS) {
    docs.push(
      makeDoc({
        id: `group:${group.id}`,
        url: `${SITE_URL}/${group.slug}`,
        title: `Chuyên Mục Trò Chơi ${group.title} Cho Bé`,
        summary: GROUP_DESCRIPTIONS[group.id] || `Tổng hợp trò chơi giáo dục chủ đề ${group.title} trên Cú Thông Minh.`,
        body: GROUP_DESCRIPTIONS[group.id] || "",
        category: "Chuyên mục trò chơi",
        kind: "group",
        tags: [group.id, group.title, group.slug],
      }),
    );
  }

  // Nhóm độ tuổi
  for (const age of AGE_GROUPS) {
    docs.push(
      makeDoc({
        id: `age:${age.id}`,
        url: `${SITE_URL}/do-tuoi/${age.slug}`,
        title: age.title,
        summary: age.description,
        body: `${age.heroDescription} Trò chơi tiêu biểu: ${age.gameIds.join(", ")}.`,
        category: "Theo độ tuổi",
        kind: "age",
        tags: [age.shortTitle, ...age.keywords, ...age.blogTags],
      }),
    );
  }

  // Lộ trình học tập
  for (const roadmap of ROADMAPS) {
    const stageSummary = roadmap.stages
      .map((s) => `Giai đoạn ${s.number}: ${s.title} (${s.subtitle})`)
      .join(". ");
    docs.push(
      makeDoc({
        id: `roadmap:${roadmap.id}`,
        url: `${SITE_URL}/lo-trinh/${roadmap.slug}`,
        title: `Lộ Trình Học Tập: ${roadmap.title} (${roadmap.ageRange[0]}-${roadmap.ageRange[1]} tuổi)`,
        summary: roadmap.description,
        body: `${stageSummary}. Tổng cộng ${getRoadmapGameIds(roadmap).length} trò chơi giáo dục tương tác.`,
        category: "Lộ trình học tập",
        kind: "roadmap",
        tags: [roadmap.title, roadmap.slug, roadmap.educationalLevel, `${roadmap.ageRange[0]} tuổi`, `${roadmap.ageRange[1]} tuổi`],
      }),
    );
  }

  // Tất cả trò chơi giáo dục
  const publicGames = getPublicGames();
  for (const game of publicGames) {
    const seo = GAME_SEO[game.id];
    docs.push(
      makeDoc({
        id: `game:${game.id}`,
        url: game.url,
        title: seo?.title || game.title,
        summary: game.description,
        body: [
          seo?.seoText || "",
          game.features.length > 0 ? `Tính năng: ${game.features.join("; ")}.` : "",
          `Gồm ${game.totalGroups} nhóm, ${game.totalLessons} bài học (${game.freeLessons} bài miễn phí).`,
        ]
          .filter(Boolean)
          .join(" "),
        category: `Trò chơi · ${game.subjectTitle}`,
        kind: "game",
        tags: [game.id, game.subjectTitle, ...game.ageGroups, ...(seo?.keywords ?? [])],
      }),
    );
  }

  // Toàn bộ bài viết blog MDX
  const posts = await getAllPosts();
  for (const post of posts) {
    const cleanBody = stripMarkdown(post.content);
    docs.push(
      makeDoc({
        id: `blog:${post.slug}`,
        url: `${SITE_URL}/blogs/${post.slug}`,
        title: post.title,
        summary: post.description || cleanBody.slice(0, 220),
        body: cleanBody,
        category: "Blog giáo dục sớm",
        kind: "blog",
        tags: post.tags ?? [],
        updatedDate: post.dateModified || post.date || undefined,
      }),
    );
  }

  return docs;
}

export async function getAgentSearchIndex(): Promise<AgentSearchDoc[]> {
  const now = Date.now();
  if (cachedSearchIndex && now - cachedSearchIndex.builtAt < INDEX_TTL_MS) {
    return cachedSearchIndex.docs;
  }
  const docs = await buildSearchIndex();
  cachedSearchIndex = { docs, builtAt: now };
  return docs;
}

function scoreField(haystack: string, token: string, exactWeight: number, partialWeight: number): number {
  if (!haystack || !token) return 0;
  if (haystack === token) return exactWeight * 1.4;
  if (` ${haystack} `.includes(` ${token} `)) return exactWeight;
  if (haystack.includes(token)) return partialWeight;
  return 0;
}

function extractSnippet(doc: AgentSearchDoc, tokens: string[]): string {
  const source = doc.body || doc.summary;
  if (!source) return doc.summary;

  const normSource = normalizeSearchText(source);
  let bestPos = -1;
  for (const tok of tokens) {
    const idx = normSource.indexOf(tok);
    if (idx !== -1 && (bestPos === -1 || idx < bestPos)) {
      bestPos = idx;
    }
  }

  if (bestPos === -1) {
    return source.length > 260 ? `${source.slice(0, 257).trimEnd()}...` : source;
  }

  const ratio = normSource.length > 0 ? bestPos / normSource.length : 0;
  const approxIdx = Math.floor(ratio * source.length);
  const start = Math.max(0, approxIdx - 80);
  const end = Math.min(source.length, start + 260);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < source.length ? "..." : "";
  return `${prefix}${source.slice(start, end).trim()}${suffix}`;
}

export async function searchSiteForAgents(options: {
  query: string;
  limit?: number;
  kind?: AgentSearchDoc["kind"];
}): Promise<{ query: string; total: number; results: AgentSearchResult[] }> {
  const rawQuery = options.query.trim().slice(0, 240);
  const limit = Math.min(20, Math.max(1, options.limit ?? 8));
  const docs = await getAgentSearchIndex();
  const pool = options.kind ? docs.filter((d) => d.kind === options.kind) : docs;

  const normQuery = normalizeSearchText(rawQuery);
  if (!normQuery) {
    const featured = pool.filter((d) => d.kind === "page" || d.kind === "roadmap").slice(0, limit);
    return {
      query: rawQuery,
      total: pool.length,
      results: featured.map((doc) => ({ doc, score: 1, snippet: doc.summary })),
    };
  }

  const tokens = normQuery.split(" ").filter(Boolean).slice(0, 16);
  const scored: AgentSearchResult[] = [];

  for (const doc of pool) {
    let score = 0;

    if (normQuery.length >= 2) {
      if (doc.normTitle.includes(normQuery)) score += 60;
      if (doc.normTags.includes(normQuery) || doc.normUrl.includes(normQuery)) score += 40;
      if (doc.normSummary.includes(normQuery)) score += 30;
      if (doc.normBody.includes(normQuery)) score += 18;
    }

    let matchedTokens = 0;
    for (const tok of tokens) {
      const tokScore =
        scoreField(doc.normTitle, tok, 14, 8) +
        scoreField(doc.normTags, tok, 10, 5) +
        scoreField(doc.normUrl, tok, 9, 4) +
        scoreField(doc.normSummary, tok, 8, 4) +
        scoreField(doc.normBody, tok, 4, 2);
      if (tokScore > 0) {
        matchedTokens += 1;
        score += tokScore;
      }
    }

    if (score <= 0) continue;

    if (tokens.length > 1) {
      const coverage = matchedTokens / tokens.length;
      if (coverage === 1) score += 25;
      else if (coverage >= 0.6) score += 10;
    }

    if (doc.kind === "page" || doc.kind === "roadmap") score += 4;
    else if (doc.kind === "game" || doc.kind === "age") score += 2;

    scored.push({
      doc,
      score,
      snippet: extractSnippet(doc, tokens),
    });
  }

  scored.sort((a, b) => b.score - a.score);

  return {
    query: rawQuery,
    total: scored.length,
    results: scored.slice(0, limit),
  };
}

export function formatSearchResultsMarkdown(params: {
  query: string;
  total: number;
  results: AgentSearchResult[];
}): string {
  const safeQuery = params.query.replace(/["\r\n]+/g, " ").trim();
  const lines: string[] = [];

  lines.push(`# Search results for: "${safeQuery}"`);
  lines.push("");

  if (!safeQuery) {
    lines.push(
      `Pass a query via \`GET ${SITE_URL}/.well-known/search?q=<query>\` (optional: \`&limit=8&type=game|blog|roadmap|age|page\`). Showing ${params.results.length} core pages out of ${params.total} indexed pages on cuthongminh.com.`,
    );
  } else if (params.results.length === 0) {
    lines.push(
      `No direct matches found on cuthongminh.com for "${safeQuery}". Try keywords like \`toan\`, \`chu cai\`, \`ghep van\`, \`tien lop 1\`, \`5 tuoi\`, \`premium\`, or browse ${SITE_URL}/llms.txt.`,
    );
  } else {
    lines.push(
      `Found ${params.total} matching page(s) on cuthongminh.com (showing top ${params.results.length}).`,
    );
  }

  lines.push("");

  params.results.forEach(({ doc, snippet }, idx) => {
    lines.push(`## ${idx + 1}. ${doc.title}`);
    const meta = [`**URL**: ${doc.url}`, `**Section**: ${doc.category}`];
    if (doc.updatedDate) meta.push(`**Updated**: ${doc.updatedDate}`);
    lines.push(`- ${meta.join(" | ")}`);
    lines.push(`- **Summary**: ${doc.summary}`);
    if (snippet && snippet !== doc.summary) {
      lines.push(`- **Excerpt**: ${snippet}`);
    }
    lines.push("");
  });

  lines.push("---");
  lines.push(
    `Discovery: [llms.txt](${SITE_URL}/llms.txt) · [API Catalog](${SITE_URL}/.well-known/api-catalog) · [MCP Server Card](${SITE_URL}/.well-known/mcp/server-card.json) · [AI Catalog](${SITE_URL}/.well-known/ai-catalog.json)`,
  );
  lines.push("");

  return lines.join("\n");
}
