import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || (!request.nextUrl.pathname.startsWith("/admin") && !request.nextUrl.pathname.startsWith("/dashboard"))) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  const isAdminLogin = request.nextUrl.pathname === "/admin/login";
  const isCustomerLogin = request.nextUrl.pathname === "/login" || request.nextUrl.pathname === "/signup";
  if (isAdminLogin && user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role === "super_admin") return NextResponse.redirect(new URL("/admin", request.url));
  }
  if (isCustomerLogin && user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role === "super_admin") return NextResponse.redirect(new URL("/admin", request.url));
    const requestedPackage = request.nextUrl.searchParams.get("package");
    if (requestedPackage && /^[0-9a-f-]{36}$/i.test(requestedPackage)) {
      const { data: pilgrimProfile } = await supabase.from("pilgrim_profiles").select("completion_percent,status").eq("user_id", user.id).maybeSingle();
      const complete = pilgrimProfile?.completion_percent === 100 && pilgrimProfile.status === "complete";
      return NextResponse.redirect(new URL(complete ? `/dashboard/packages?package=${requestedPackage}` : `/dashboard/profile?package=${requestedPackage}`, request.url));
    }
    const requestedNext = request.nextUrl.searchParams.get("next");
    const next = requestedNext?.startsWith("/dashboard") && !requestedNext.startsWith("//") ? requestedNext : "/dashboard";
    return NextResponse.redirect(new URL(next, request.url));
  }
  if (request.nextUrl.pathname.startsWith("/admin") && !isAdminLogin) {
    if (!user) return NextResponse.redirect(new URL("/admin/login", request.url));
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "super_admin") return NextResponse.redirect(new URL("/admin/login?error=unauthorized", request.url));
  }
  if (request.nextUrl.pathname.startsWith("/dashboard")) {
    if (!user) return NextResponse.redirect(new URL("/login", request.url));
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role === "super_admin") return NextResponse.redirect(new URL("/admin", request.url));
  }
  return response;
}

export const config = { matcher: ["/admin/:path*", "/dashboard/:path*", "/login", "/signup"] };
