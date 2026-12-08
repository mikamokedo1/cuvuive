import { SITE_URL } from "@/libs/agent-catalog";

export const dynamic = "force-static";

export function GET() {
  const aiCatalog = {
    specVersion: "1.0",
    host: {
      displayName: "Cú Thông Minh",
      identifier: "did:web:cuthongminh.com",
    },
    entries: [
      {
        identifier: "urn:air:cuthongminh.com:server:mcp",
        displayName: "Cú Thông Minh Model Context Protocol Server",
        type: "application/mcp-server-card+json",
        url: `${SITE_URL}/.well-known/mcp/server-card.json`,
        representativeQueries: [
          "trò chơi giáo dục cho bé 3-8 tuổi",
          "lộ trình tiền lớp 1 cho bé 5 tuổi",
          "tìm game học toán tiếng Việt cho trẻ mầm non",
          "bảng giá gói premium trọn đời Cú Thông Minh",
        ],
      },
      {
        identifier: "urn:air:cuthongminh.com:api:catalog",
        displayName: "Cú Thông Minh Public Content API Catalog",
        type: "application/linkset+json",
        url: `${SITE_URL}/.well-known/api-catalog`,
        representativeQueries: [
          "Cú Thông Minh public catalog API",
          "list Vietnamese kids educational games JSON",
        ],
      },
      {
        identifier: "urn:air:cuthongminh.com:skills:index",
        displayName: "Cú Thông Minh Agent Skills Index",
        type: "application/json",
        url: `${SITE_URL}/.well-known/agent-skills/index.json`,
        representativeQueries: [
          "browse Cú Thông Minh educational games and parenting blog",
        ],
      },
      {
        identifier: "urn:air:cuthongminh.com:guide:llms",
        displayName: "Cú Thông Minh LLMs Overview & Full Directory",
        type: "text/plain",
        url: `${SITE_URL}/llms.txt`,
        representativeQueries: [
          "giới thiệu nền tảng học tập Cú Thông Minh",
          "danh sách bài viết nuôi dạy con và giáo dục sớm",
        ],
      },
    ],
  };

  return new Response(JSON.stringify(aiCatalog, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
