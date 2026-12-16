import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { COOKIE_OPTIONS } from "./app/_libs/supabase/cookieOptions";

// ログインが必要なパス(公開ページは含めない)
const PROTECTED_PATHS = ["/admin", "/api/admin"];

const isProtectedPath = (pathname: string) =>
  PROTECTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

export const proxy = async (request: NextRequest) => {
  const ref = { response: NextResponse.next({ request }) };

  const supabase = createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          // 後続の Server Component・API にも更新後の Cookie を渡す
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          const previousCookies = ref.response.cookies.getAll();
          ref.response = NextResponse.next({ request });
          previousCookies.forEach((cookie) => ref.response.cookies.set(cookie));

          cookiesToSet.forEach(({ name, value, options }) =>
            ref.response.cookies.set(name, value, {
              ...options,
              ...COOKIE_OPTIONS,
            }),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user && isProtectedPath(pathname)) {
    // API には HTML へのリダイレクトではなく 401 の JSON を返す
    if (pathname.startsWith("/api/")) {
      const unauthorizedResponse = NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
      ref.response.cookies.getAll().forEach((cookie) =>
        unauthorizedResponse.cookies.set(cookie),
      );
      return unauthorizedResponse;
    }

    const url = request.nextUrl.clone();
    url.pathname = "/sign_in";
    const redirectResponse = NextResponse.redirect(url);
    // 更新・削除した Cookie をリダイレクト時にもブラウザーへ返す
    ref.response.cookies.getAll().forEach((cookie) =>
      redirectResponse.cookies.set(cookie),
    );
    ref.response = redirectResponse;
  }
  return ref.response;
};

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
