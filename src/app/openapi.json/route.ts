import { COMPANY } from "@/libs/constants/company";
import { SITE_URL } from "@/libs/agent-catalog";

export const dynamic = "force-static";

export function GET() {
  const spec = {
    openapi: "3.1.0",
    info: {
      title: "Cú Thông Minh Public Content & Discovery API",
      version: "1.0.0",
      description:
        "Read-only public API for discovering Vietnamese early-childhood educational games (ages 3–8), structured learning roadmaps, parenting articles, and pricing on Cú Thông Minh (cuthongminh.com).",
      contact: {
        name: COMPANY.LEGAL_NAME,
        url: SITE_URL,
        email: COMPANY.SUPPORT_EMAIL,
      },
    },
    servers: [{ url: SITE_URL, description: "Production" }],
    paths: {
      "/api/public/catalog": {
        get: {
          operationId: "getPublicCatalog",
          summary: "Get public educational games, roadmaps, age groups, and pricing",
          parameters: [
            {
              name: "type",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["all", "games", "roadmaps", "ages", "pricing"], default: "all" },
              description: "Subset of catalog data to return.",
            },
            {
              name: "age",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["3-tuoi", "4-tuoi", "5-tuoi", "6-8-tuoi"] },
              description: "Filter games by target child age group.",
            },
            {
              name: "subject",
              in: "query",
              required: false,
              schema: {
                type: "string",
                enum: ["math", "language", "english", "logic", "science", "life-skill", "geography", "music", "art"],
              },
              description: "Filter games by subject category.",
            },
            {
              name: "roadmap",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["be-kham-pha", "tien-lop-1", "tieu-hoc-vui"] },
              description: "Filter roadmaps by slug when type=roadmaps.",
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 100 },
              description: "Maximum number of games to return.",
            },
          ],
          responses: {
            "200": {
              description: "Public educational catalog JSON",
              content: { "application/json": { schema: { type: "object" } } },
            },
          },
        },
      },
      "/.well-known/search": {
        get: {
          operationId: "searchSiteForAgents",
          summary: "Search games, learning roadmaps, parent tools, and blog articles in Markdown",
          parameters: [
            {
              name: "q",
              in: "query",
              required: false,
              schema: { type: "string" },
              description: "Search keywords (supports Vietnamese with or without diacritics).",
            },
            {
              name: "type",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["page", "game", "group", "age", "roadmap", "blog"] },
              description: "Optional document type filter.",
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 20, default: 8 },
            },
          ],
          responses: {
            "200": {
              description: "Ranked Markdown search results",
              content: { "text/markdown": { schema: { type: "string" } } },
            },
          },
        },
      },
      "/api/mcp": {
        post: {
          operationId: "mcpJsonRpc",
          summary: "Stateless Streamable HTTP Model Context Protocol (MCP) endpoint (read-only public tools)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["jsonrpc", "method"],
                  properties: {
                    jsonrpc: { type: "string", const: "2.0" },
                    id: { oneOf: [{ type: "string" }, { type: "integer" }] },
                    method: { type: "string", enum: ["initialize", "ping", "tools/list", "tools/call"] },
                    params: { type: "object" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "JSON-RPC 2.0 MCP response",
              content: { "application/json": { schema: { type: "object" } } },
            },
          },
        },
      },
    },
  };

  return new Response(JSON.stringify(spec, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/openapi+json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
