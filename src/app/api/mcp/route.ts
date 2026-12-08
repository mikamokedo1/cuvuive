import type { NextRequest } from "next/server";
import {
  type AgentSearchDoc,
  formatSearchResultsMarkdown,
  getPublicGames,
  getPublicPricing,
  getPublicRoadmaps,
  searchSiteForAgents,
} from "@/libs/agent-catalog";

export const dynamic = "force-dynamic";

const PROTOCOL_VERSION = "2025-11-25";

const MCP_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version",
  "Cache-Control": "no-store",
};

const MCP_TOOLS = [
  {
    name: "search_content",
    description:
      "Search educational games, learning roadmaps, parent tools, and parenting blog articles on Cú Thông Minh (cuthongminh.com). Supports Vietnamese with or without diacritics.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search keywords (e.g. 'toan lop 1', 'ghep van', '5 tuoi', 'premium')" },
        type: {
          type: "string",
          enum: ["page", "game", "group", "age", "roadmap", "blog"],
          description: "Optional filter by content type",
        },
        limit: { type: "integer", minimum: 1, maximum: 15, description: "Max results (default 6)" },
      },
      required: ["query"],
    },
  },
  {
    name: "list_games",
    description:
      "List interactive Vietnamese educational games for children aged 3–8, optionally filtered by age group or subject.",
    inputSchema: {
      type: "object",
      properties: {
        age: {
          type: "string",
          enum: ["3-tuoi", "4-tuoi", "5-tuoi", "6-8-tuoi"],
          description: "Target child age group",
        },
        subject: {
          type: "string",
          enum: ["math", "language", "english", "logic", "science", "life-skill", "geography", "music", "art"],
          description: "Subject category",
        },
        limit: { type: "integer", minimum: 1, maximum: 50, description: "Max games to return" },
      },
    },
  },
  {
    name: "get_learning_roadmap",
    description:
      "Get structured early-childhood learning roadmaps (Bé Khám Phá 3–4t, Tiền Lớp 1 5–6t, Tiểu Học Vui 7–8+t) with stages and game links.",
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          enum: ["be-kham-pha", "tien-lop-1", "tieu-hoc-vui"],
          description: "Optional roadmap slug; omit to return all 3 roadmaps",
        },
      },
    },
  },
  {
    name: "get_pricing_info",
    description:
      "Get official Free vs Premium Lifetime pricing details, included features, and payment info for Cú Thông Minh.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
] as const;

interface JsonRpcRequest {
  jsonrpc?: unknown;
  id?: string | number | null;
  method?: unknown;
  params?: Record<string, unknown>;
}

function rpcResult(id: string | number | null | undefined, result: unknown) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, result }), {
    status: 200,
    headers: MCP_HEADERS,
  });
}

function rpcError(id: string | number | null | undefined, code: number, message: string, httpStatus = 200) {
  return new Response(
    JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }),
    { status: httpStatus, headers: MCP_HEADERS },
  );
}

const VALID_KINDS = new Set<AgentSearchDoc["kind"]>(["page", "game", "group", "age", "roadmap", "blog"]);

async function executeTool(name: string, args: Record<string, unknown>) {
  switch (name) {
    case "search_content": {
      const query = typeof args.query === "string" ? args.query : "";
      const rawKind = typeof args.type === "string" ? (args.type.toLowerCase() as AgentSearchDoc["kind"]) : undefined;
      const kind = rawKind && VALID_KINDS.has(rawKind) ? rawKind : undefined;
      const limit = typeof args.limit === "number" && Number.isFinite(args.limit) ? Math.min(15, Math.max(1, args.limit)) : 6;
      const res = await searchSiteForAgents({ query, kind, limit });
      return {
        content: [{ type: "text", text: formatSearchResultsMarkdown(res) }],
        isError: false,
      };
    }
    case "list_games": {
      const age = typeof args.age === "string" ? args.age : undefined;
      const subject = typeof args.subject === "string" ? args.subject : undefined;
      const limit = typeof args.limit === "number" && Number.isFinite(args.limit) ? Math.min(50, Math.max(1, args.limit)) : 30;
      const games = getPublicGames({ age, subject, limit });
      return {
        content: [{ type: "text", text: JSON.stringify({ total: games.length, games }, null, 2) }],
        isError: false,
      };
    }
    case "get_learning_roadmap": {
      const slug = typeof args.slug === "string" ? args.slug : undefined;
      const roadmaps = getPublicRoadmaps(slug);
      return {
        content: [{ type: "text", text: JSON.stringify({ total: roadmaps.length, roadmaps }, null, 2) }],
        isError: false,
      };
    }
    case "get_pricing_info": {
      return {
        content: [{ type: "text", text: JSON.stringify(getPublicPricing(), null, 2) }],
        isError: false,
      };
    }
    default:
      return null;
  }
}

export async function POST(request: NextRequest) {
  let body: JsonRpcRequest;
  try {
    body = (await request.json()) as JsonRpcRequest;
  } catch {
    return rpcError(null, -32700, "Parse error: invalid JSON body", 400);
  }

  if (!body || body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return rpcError(body?.id, -32600, "Invalid Request: expected JSON-RPC 2.0 object with method", 400);
  }

  // Notifications have no id and expect 202 Accepted
  if (body.method.startsWith("notifications/")) {
    return new Response(null, { status: 202, headers: MCP_HEADERS });
  }

  switch (body.method) {
    case "initialize": {
      const requestedVersion =
        typeof body.params?.protocolVersion === "string" ? body.params.protocolVersion : PROTOCOL_VERSION;
      return rpcResult(body.id, {
        protocolVersion: requestedVersion,
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: "cu-thong-minh",
          title: "Cú Thông Minh",
          version: "1.0.0",
        },
      });
    }
    case "ping":
      return rpcResult(body.id, {});
    case "tools/list":
      return rpcResult(body.id, { tools: MCP_TOOLS });
    case "tools/call": {
      const toolName = typeof body.params?.name === "string" ? body.params.name : "";
      const toolArgs =
        body.params?.arguments && typeof body.params.arguments === "object"
          ? (body.params.arguments as Record<string, unknown>)
          : {};
      const result = await executeTool(toolName, toolArgs);
      if (!result) {
        return rpcError(body.id, -32602, `Unknown tool: ${toolName}`);
      }
      return rpcResult(body.id, result);
    }
    default:
      return rpcError(body.id, -32601, `Method not found: ${body.method}`);
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: MCP_HEADERS });
}
