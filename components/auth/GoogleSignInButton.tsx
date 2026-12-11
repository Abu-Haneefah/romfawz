"use client";

import { createClient } from "@/lib/supabase/browser";
import { LoaderCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";

const errors: Record<string, string> = {
  oauth: "Google sign-in could not be started. Please try again.",
  callback: "We couldn’t finish your sign-in. Please try again.",
  configuration: "Sign-in is not configured yet. Please contact Romfawz support.",
};

export function GoogleSignInButton() {
  const params = useSearchParams();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn() {
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const packageId = params.get("package");
      const paymentPlan = params.get("payment_plan") === "installments" ? "installments" : "full";
      const installments = Math.max(2, Math.min(12, Number(params.get("installments")) || 4));
      const nextParam = params.get("next") || (packageId && /^[0-9a-f-]{36}$/i.test(packageId) ? `/programs/${encodeURIComponent(packageId)}?register=1&payment_plan=${paymentPlan}&installments=${installments}` : "/dashboard");
      const safeDashboard = nextParam.startsWith("/dashboard/") && !nextParam.startsWith("//");
      const safeProgram = /^\/programs\/[0-9a-f-]{36}(?:\?[^#]*)?$/i.test(nextParam);
      const next = safeDashboard || safeProgram ? nextParam : "/dashboard";
      const callback = new URL("/auth/callback", window.location.origin);
      callback.searchParams.set("next", next);
      const { error: authError } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback.toString(), queryParams: { access_type: "offline", prompt: "select_account" } } });
      if (authError) throw authError;
    } catch {
      setError("Google sign-in could not be started. Check your connection and try again.");
      toast.error({ title: "Google sign-in failed", description: "Check your connection and try again." });
      setBusy(false);
    }
  }

  const routeError = params.get("error") || "";
  useEffect(() => {
    if (routeError && errors[routeError]) toast.error({ title: "Sign-in needs attention", description: errors[routeError] });
  }, [routeError, toast]);
  return <div>
    {(error || (routeError && errors[routeError])) && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800">{error || errors[routeError]}</p>}
    <button type="button" onClick={() => void signIn()} disabled={busy} className="flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-gold px-5 text-sm font-semibold text-espresso shadow-[0_9px_20px_-12px_rgba(146,99,13,.75)] transition hover:-translate-y-0.5 hover:bg-[#efba42] disabled:cursor-wait disabled:opacity-70">
      {busy ? <LoaderCircle size={17} className="animate-spin" /> : <GoogleMark />}{busy ? "Connecting to Google…" : "Continue with Google"}
    </button>
    <p className="mt-4 text-center text-[11px] leading-5 text-[#897767]">New to Romfawz? Google sign-in creates your pilgrim account securely.</p>
  </div>;
}

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5 rounded-full bg-white p-0.5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.75 7.18l7.73 6C44.43 37.93 46.98 31.79 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.2A23.92 23.92 0 0 0 0 24c0 3.86.92 7.5 2.53 10.78l8-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-8 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>;
}
