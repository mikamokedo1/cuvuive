export const dynamic = "force-static";

// Personal Agent Protocol (Poppy) draft 0.1 — website-only discovery manifest
// Spec: https://personalagentprotocol.org/docs/spec#3-discovery
export function GET() {
  const manifest = {
    protocol_version: "0.1",
    organization: {
      name: "Cú Thông Minh",
      domain: "cuthongminh.com",
    },
    web: {},
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
