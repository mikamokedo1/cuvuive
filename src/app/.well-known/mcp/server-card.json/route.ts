import { SITE_URL } from "@/libs/agent-catalog";

export const dynamic = "force-static";

const TOOLS = [
  {
    name: "search_content",
    description:
      "Search educational games, learning roadmaps, parent tools, and parenting blog articles on Cú Thông Minh (cuthongminh.com). Supports Vietnamese with or without diacritics.",
  },
  {
    name: "list_games",
    description:
      "List interactive Vietnamese educational games for children aged 3–8, optionally filtered by age group or subject.",
  },
  {
    name: "get_learning_roadmap",
    description:
      "Get structured early-childhood learning roadmaps (Bé Khám Phá 3–4t, Tiền Lớp 1 5–6t, Tiểu Học Vui 7–8+t) with stages and game links.",
  },
  {
    name: "get_pricing_info",
    description:
      "Get official Free vs Premium Lifetime pricing details, included features, and payment info for Cú Thông Minh.",
  },
];

export function GET() {
  const serverCard = {
    $schema: "https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/schema/server-card.json",
    version: "1.0",
    protocolVersion: "2025-11-25",
    serverInfo: {
      name: "cu-thong-minh",
      title: "Cú Thông Minh",
      version: "1.0.0",
      description:
        "Read-only public MCP server for discovering interactive Vietnamese early-childhood educational games (ages 3–8), learning roadmaps, parenting blog guides, and pricing on Cú Thông Minh.",
      websiteUrl: SITE_URL,
    },
    transport: {
      type: "streamable-http",
      url: `${SITE_URL}/api/mcp`,
      endpoint: `${SITE_URL}/api/mcp`,
    },
    authentication: {
      required: false,
      schemes: [],
    },
    capabilities: {
      tools: { listChanged: false },
    },
    tools: TOOLS,
    documentation: `${SITE_URL}/llms.txt`,
  };

  return new Response(JSON.stringify(serverCard, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
