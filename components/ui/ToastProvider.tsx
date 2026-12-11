"use client";

import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type ToastKind = "success" | "error" | "info";
type ToastMessage = { id: string; kind: ToastKind; title: string; description?: string };
type ToastInput = { title: string; description?: string };
type ToastApi = { success: (input: ToastInput) => void; error: (input: ToastInput) => void; info: (input: ToastInput) => void };

const ToastContext = createContext<ToastApi | null>(null);

function RouteToastListener({ onToast }: { onToast: (message: ToastMessage) => void }) {
  const pathname = usePathname();

  useEffect(() => {
    const url = new URL(window.location.href);
    const kind = url.searchParams.get("toast");
    if (!kind) return;
    const notices: Record<string, ToastMessage> = {
      login: { id: "route-login", kind: "success", title: "Welcome to Romfawz", description: "You are signed in and your dashboard is ready." },
      logout: { id: "route-logout", kind: "success", title: "Signed out", description: "You have safely signed out of your Romfawz account." },
      registered: { id: "route-registered", kind: "success", title: "Program registration received", description: "Your application is ready. Review the program and continue to payment." },
      existing: { id: "route-existing", kind: "info", title: "Application already exists", description: "Your existing program application is open in the dashboard." },
      payment: { id: "route-payment", kind: "success", title: "Payment submitted", description: "Your transfer is recorded and waiting for Romfawz confirmation." },
      read: { id: "route-read", kind: "success", title: "Notification marked as read", description: "Your Romfawz updates are up to date." },
    };
    const notice = notices[kind];
    if (notice) onToast(notice);
    url.searchParams.delete("toast");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [pathname, onToast]);

  return null;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastMessage[]>([]);
  const push = useCallback((kind: ToastKind, input: ToastInput) => {
    const id = crypto.randomUUID();
    setItems((current) => [...current.slice(-3), { id, kind, ...input }]);
    window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 6000);
  }, []);
  const pushRouteToast = useCallback((notice: ToastMessage) => {
    setItems((current) => current.some((item) => item.id === notice.id) ? current : [...current.slice(-3), notice]);
    window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== notice.id)), 6000);
  }, []);
  const api = useMemo<ToastApi>(() => ({ success: (input) => push("success", input), error: (input) => push("error", input), info: (input) => push("info", input) }), [push]);

  return <ToastContext.Provider value={api}><Suspense fallback={null}><RouteToastListener onToast={pushRouteToast} /></Suspense>{children}<div aria-label="Notifications" className="pointer-events-none fixed bottom-4 right-4 z-[300] flex w-[min(calc(100vw-2rem),420px)] flex-col gap-2 sm:bottom-6 sm:right-6">{items.map((item) => {
    const Icon = item.kind === "success" ? CheckCircle2 : item.kind === "error" ? AlertCircle : Info;
    const tone = item.kind === "success" ? "border-emerald-200 text-emerald-900" : item.kind === "error" ? "border-red-200 text-red-900" : "border-[#e6d8bd] text-[#57422a]";
    const iconTone = item.kind === "success" ? "bg-emerald-50 text-emerald-700" : item.kind === "error" ? "bg-red-50 text-red-700" : "bg-[#f6efdf] text-[#947331]";
    return <div key={item.id} role={item.kind === "error" ? "alert" : "status"} aria-live={item.kind === "error" ? "assertive" : "polite"} className={`pointer-events-auto flex items-start gap-3 rounded-2xl border bg-[#fffdf9] p-4 shadow-[0_20px_60px_-20px_rgba(43,24,16,.45)] animate-in fade-in slide-in-from-bottom-3 ${tone}`}><span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${iconTone}`}><Icon size={18} /></span><span className="min-w-0 flex-1"><strong className="block text-sm font-semibold">{item.title}</strong>{item.description && <span className="mt-1 block text-xs leading-5 text-[#786757]">{item.description}</span>}</span><button type="button" aria-label="Dismiss notification" onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))} className="rounded-lg p-1 text-[#8b7968] transition hover:bg-[#f4eee5]"><X size={16} /></button></div>;
  })}</div></ToastContext.Provider>;
}

export function useToast() {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error("useToast must be used within ToastProvider");
  return toast;
}
