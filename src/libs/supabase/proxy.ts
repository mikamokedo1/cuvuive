import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const publicPaths = [
  "/",
  "/games",
  "/auth",
  "/blogs",
  "/about-us",
  "/editorial-policy",
  "/privacy",
  "/terms",
  "/chinh-sach-giao-dich",
  "/chinh-sach-gia",
  "/chinh-sach-thanh-toan",
  "/dieu-kien-cung-cap-dich-vu",
  "/cham-dut-va-hoan-tien",
  "/giai-quyet-khieu-nai",
  "/feedback",
  "/api/",
  // Group landing pages (SEO)
  "/tro-choi-tu-duy",
  "/tro-choi-my-thuat",
  "/ky-nang-song",
  "/dia-ly-tu-nhien",
  "/am-nhac",
  "/khoa-hoc",
  "/hoc-tieng-viet-cho-be",
  "/tro-choi-toan-hoc",
  "/gioi-thieu-kiem-tien",
  "/share",
  "/sounds",
  "/upgrade",
  "/do-tuoi",
  "/cong-cu",
  "/leaderboard",
  "/lo-trinh",
  // Agent readiness
  "/.well-known",
];

function isPublicPath(pathname: string): boolean {
  return pathname === "/" || publicPaths.some((path) => path !== "/" && pathname.startsWith(path));
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // Always create the Supabase client to keep server-side cookies in sync
  // with the client-side session. Without this, token refreshes on the client
  // would leave the server cookies stale, causing RSC fetches (e.g.
  // /games?_rsc=...) to fail with expired auth after the user returns to the
  // site after hours — crashing the React tree with "Rendered more hooks".
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
        },
      },
    },
  );

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: getClaims() refreshes the session cookie if needed.
  // We run this for ALL paths (including public) to keep cookies in sync.
  let user = null;
  try {
    const { data } = await supabase.auth.getClaims();
    user = data?.claims;
  } catch {
    // JWT has expired or is invalid — sign the user out so stale cookies are
    // cleared and a fresh session can be established on next login.
    await supabase.auth.signOut();
  }

  // For public paths, allow access regardless of auth state
  if (isPublicPath(request.nextUrl.pathname)) {
    return supabaseResponse;
  }

  // For protected paths, redirect to login if no user
  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    return NextResponse.redirect(url);
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is. If you're
  // creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse;
}
