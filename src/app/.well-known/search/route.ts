import type { NextRequest } from "next/server";
import {
  type AgentSearchDoc,
  formatSearchResultsMarkdown,
  searchSiteForAgents,
} from "@/libs/agent-catalog";

export const dynamic = "force-dynamic";

const ALLOWED_KINDS = new Set<AgentSearchDoc["kind"]>(["page", "game", "group", "age", "roadmap", "blog"]);

const COMMON_HEADERS = {
  "Content-Type": "text/markdown; charset=utf-8",
  "Accept-Query": "text/plain, application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type",
  "Content-Signal": "ai-train=no, search=yes, ai-input=yes",
  "Vary": "Accept",
  "Cache-Control": "public, max-age=300, s-maxage=300",
};

function parseLimit(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseKind(raw: string | null): AgentSearchDoc["kind"] | undefined {
  if (!raw) return undefined;
  const lowered = raw.toLowerCase() as AgentSearchDoc["kind"];
  return ALLOWED_KINDS.has(lowered) ? lowered : undefined;
}

async function buildMarkdownResponse(
  query: string,
  limit?: number,
  kind?: AgentSearchDoc["kind"],
): Promise<Response> {
  const result = await searchSiteForAgents({ query, limit, kind });
  const body = formatSearchResultsMarkdown(result);
  const tokenCount = Math.ceil(body.length / 4);

  return new Response(body, {
    status: 200,
    headers: {
      ...COMMON_HEADERS,
      "x-markdown-tokens": tokenCount.toString(),
    },
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = searchParams.get("q") ?? searchParams.get("query") ?? "";
  const limit = parseLimit(searchParams.get("limit"));
  const kind = parseKind(searchParams.get("type") ?? searchParams.get("kind"));

  return buildMarkdownResponse(query, limit, kind);
}

export async function POST(request: NextRequest) {
  const contentType = (request.headers.get("content-type") || "").toLowerCase();
  let query = "";
  let limit: number | undefined;
  let kind: AgentSearchDoc["kind"] | undefined;

  try {
    if (contentType.includes("application/json")) {
      const json = (await request.json()) as {
        q?: unknown;
        query?: unknown;
        limit?: unknown;
        type?: unknown;
      };
      if (typeof json.q === "string") query = json.q;
      else if (typeof json.query === "string") query = json.query;
      if (typeof json.limit === "number" && Number.isFinite(json.limit)) limit = json.limit;
      if (typeof json.type === "string") kind = parseKind(json.type);
    } else {
      query = (await request.text()).trim();
    }
  } catch {
    return new Response('# Search results for: ""\n\nInvalid search request payload.\n', {
      status: 400,
      headers: COMMON_HEADERS,
    });
  }

  return buildMarkdownResponse(query, limit, kind);
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Accept, Content-Type",
      "Accept-Query": "text/plain, application/json",
    },
  });
}
