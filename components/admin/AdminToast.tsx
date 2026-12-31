"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { useEffect, useMemo } from "react";

type Notice = { kind: "success" | "error"; title: string; message: string };

export function AdminToast() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const notice = useMemo<Notice | null>(() => {
    const saved = params.get("saved");
    const error = params.get("error");
    const loggedOut = params.get("logged_out");
    if (loggedOut) return { kind: "success", title: "Signed out", message: "You have safely signed out of Romfawz admin." };
    if (error) {
      const errorMessages: Record<string, string> = {
        invalid: "Please review the details and try again.",
        in_use: "This program has pilgrim applications and can’t be deleted. Unpublish it instead.",
        missing: "This program could not be found. Refresh and try again.",
        not_pending: "This profile isn’t awaiting review — it may already be approved or not yet submitted for review.",
        note_required: "Please add a note (at least 4 characters) explaining what the pilgrim should change.",
      };
      return { kind: "error", title: "Action needs attention", message: errorMessages[error] || "We couldn’t complete that action. Please try again." };
    }
    if (!saved) return null;
    const titles: Record<string, string> = { confirm: "Payment confirmed", reject: "Payment declined", needs_info: "Follow-up requested", profile: "Profile updated", announcement: "Announcement published", deleted: "Announcement removed", program_deleted: "Program deleted", approved: "Pilgrim profile approved", changes_requested: "Profile changes requested" };
    const mailFailed = params.get("mail") === "unavailable";
    return { kind: "success", title: titles[saved] || "Changes saved", message: mailFailed ? "Your changes are saved. The email notification could not be sent." : "Your changes have been recorded successfully." };
  }, [params]);

  useEffect(() => {
    const saved = params.get("saved");
    const error = params.get("error");
    const loggedOut = params.get("logged_out");
    if (!saved && !error && !loggedOut) return;

    const timeout = window.setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      next.delete("saved");
      next.delete("error");
      next.delete("logged_out");
      next.delete("mail");
      router.replace(`${pathname}${next.size ? `?${next.toString()}` : ""}`, { scroll: false });
    }, 5200);
    return () => window.clearTimeout(timeout);
  }, [params, pathname, router]);

  const dismiss = () => {
    const next = new URLSearchParams(params.toString());
    next.delete("saved"); next.delete("error"); next.delete("logged_out"); next.delete("mail");
    router.replace(`${pathname}${next.size ? `?${next.toString()}` : ""}`, { scroll: false });
  };

  if (!notice) return null;
  const success = notice.kind === "success";
  const Icon = success ? CheckCircle2 : CircleAlert;
  return <div role={success ? "status" : "alert"} aria-live={success ? "polite" : "assertive"} className="fixed bottom-5 right-5 z-[120] flex w-[min(92vw,390px)] items-start gap-3 rounded-2xl border border-[#eadfce] bg-[#fffdf9] p-4 text-[#392a20] shadow-[0_20px_60px_-20px_rgba(43,24,16,.45)] animate-in fade-in slide-in-from-bottom-3">
    <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${success ? "bg-[#e9f2ee] text-[#28735f]" : "bg-red-50 text-red-700"}`}><Icon size={18} /></span>
    <span className="min-w-0 flex-1"><strong className="block text-sm font-semibold">{notice.title}</strong><span className="mt-1 block text-xs leading-5 text-[#786757]">{notice.message}</span></span>
    <button type="button" aria-label="Dismiss notification" onClick={dismiss} className="rounded-lg p-1 text-[#8b7968] transition hover:bg-[#f4eee5]"><X size={16} /></button>
  </div>;
}
