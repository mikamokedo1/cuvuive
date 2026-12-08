import { GET as getLlmsFull } from "@/app/llms-full.txt/route";

export const dynamic = "force-static";

const AGENT_SEARCH_FRONTMATTER = `---
agent:
  instructions: "Use this search API to find educational games, learning roadmaps (3-8 years old), parenting blog guides, tools, and pricing across cuthongminh.com with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown."
  endpoint: "https://cuthongminh.com/.well-known/search?q={query}"
  method: "GET"
  documentation: "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/"
---

`;

const LINK_HEADER =
  '</.well-known/api-catalog>; rel="api-catalog", </.well-known/ai-catalog.json>; rel="service-desc", </.well-known/mcp/server-card.json>; rel="service-desc", </.well-known/agent-skills/index.json>; rel="related", <https://cuthongminh.com/llms.txt>; rel="alternate"; type="text/plain"; title="LLMs.txt", <https://cuthongminh.com/llms-full.txt>; rel="alternate"; type="text/plain"; title="LLMs Full.txt"';

export async function GET() {
  const llmsRes = getLlmsFull();
  const llmsBody = await llmsRes.text();
  const body = `${AGENT_SEARCH_FRONTMATTER}${llmsBody}`;
  const tokenCount = Math.ceil(body.length / 4);

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "x-markdown-tokens": tokenCount.toString(),
      "Content-Signal": "ai-train=no, search=yes, ai-input=yes",
      "Link": LINK_HEADER,
      "Vary": "Accept",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
