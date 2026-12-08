import type { NextRequest } from "next/server";
import { AGE_GROUPS } from "@/libs/constants/ages";
import { GROUP_DESCRIPTIONS, GROUPS } from "@/libs/constants/groups";
import {
  getPublicGames,
  getPublicPricing,
  getPublicRoadmaps,
  SITE_URL,
  TOTAL_GAMES,
  TOTAL_LESSONS,
} from "@/libs/agent-catalog";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type",
  "Cache-Control": "public, max-age=300, s-maxage=300",
};

export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const type = (searchParams.get("type") || "all").toLowerCase();
  const age = searchParams.get("age") || undefined;
  const subject = searchParams.get("subject") || undefined;
  const roadmapSlug = searchParams.get("roadmap") || undefined;
  const rawLimit = searchParams.get("limit");
  const parsedLimit = rawLimit ? Number.parseInt(rawLimit, 10) : undefined;
  const limit = parsedLimit && Number.isFinite(parsedLimit) ? Math.min(100, Math.max(1, parsedLimit)) : undefined;

  if (type === "games") {
    const games = getPublicGames({ age, subject, limit });
    return new Response(
      JSON.stringify({ total: games.length, totalAllGames: TOTAL_GAMES, games }, null, 2),
      { status: 200, headers: CORS_HEADERS },
    );
  }

  if (type === "roadmaps") {
    const roadmaps = getPublicRoadmaps(roadmapSlug);
    return new Response(JSON.stringify({ total: roadmaps.length, roadmaps }, null, 2), {
      status: 200,
      headers: CORS_HEADERS,
    });
  }

  if (type === "pricing") {
    return new Response(JSON.stringify(getPublicPricing(), null, 2), {
      status: 200,
      headers: CORS_HEADERS,
    });
  }

  if (type === "ages") {
    const ages = AGE_GROUPS.map((a) => ({
      id: a.id,
      title: a.title,
      shortTitle: a.shortTitle,
      description: a.description,
      url: `${SITE_URL}/do-tuoi/${a.slug}`,
      gameIds: a.gameIds,
    }));
    return new Response(JSON.stringify({ total: ages.length, ages }, null, 2), {
      status: 200,
      headers: CORS_HEADERS,
    });
  }

  const subjects = GROUPS.map((g) => ({
    id: g.id,
    title: g.title,
    url: `${SITE_URL}/${g.slug}`,
    description: GROUP_DESCRIPTIONS[g.id] || "",
  }));

  const payload = {
    name: "Cú Thông Minh",
    website: SITE_URL,
    language: "vi",
    audience: "Trẻ em Việt Nam 3-8 tuổi, phụ huynh và giáo viên mầm non",
    stats: {
      totalGames: TOTAL_GAMES,
      totalLessons: TOTAL_LESSONS,
      totalSubjects: subjects.length,
      totalRoadmaps: 3,
    },
    subjects,
    ageGroups: AGE_GROUPS.map((a) => ({
      id: a.id,
      title: a.title,
      url: `${SITE_URL}/do-tuoi/${a.slug}`,
      gameCount: a.gameIds.length,
    })),
    roadmaps: getPublicRoadmaps(),
    pricing: getPublicPricing(),
    games: getPublicGames({ age, subject, limit }),
  };

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: CORS_HEADERS,
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
