import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const rawNext = request.nextUrl.searchParams.get("next") || "/dashboard";
  const programNext = /^\/programs\/[0-9a-f-]{36}(?:\?[^#]*)?$/i.test(rawNext);
  const next = rawNext.startsWith("/dashboard") && !rawNext.startsWith("//") || programNext ? rawNext : "/dashboard";
  if (!code) return NextResponse.redirect(new URL("/login?error=callback", request.url));
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL("/login?error=callback", request.url));
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.redirect(new URL("/login?error=callback", request.url));
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    const destination = profile?.role === "super_admin" ? "/admin?toast=login" : `${next}${next.includes("?") ? "&" : "?"}toast=login`;
    return NextResponse.redirect(new URL(destination, request.url));
  } catch {
    return NextResponse.redirect(new URL("/login?error=configuration", request.url));
  }
}
