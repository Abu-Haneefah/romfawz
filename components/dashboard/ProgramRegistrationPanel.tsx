"use client";

import { createPilgrimApplication } from "@/app/dashboard/actions";
import { useToast } from "@/components/ui/ToastProvider";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { ArrowRight, CheckCircle2, LoaderCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ProgramTier } from "@/lib/program-pricing";

export function ProgramRegistrationPanel({ packageId, title, price, currency, isAuthenticated, canRegister, returning = false, initialPlan = "full", initialCount = 4, tiers = [], quoteOnly = false }: {
  packageId: string; title: string; price: number; currency: string; isAuthenticated: boolean; canRegister: boolean; returning?: boolean; initialPlan?: "full" | "installments"; initialCount?: number;
  tiers?: ProgramTier[]; quoteOnly?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [plan, setPlan] = useState<"full" | "installments">(initialPlan);
  const [count, setCount] = useState(initialCount);
  const [tierIndex, setTierIndex] = useState(0);
  const [roomIndex, setRoomIndex] = useState(0);
  const tier = tiers[tierIndex];
  const room = tier?.rooms[roomIndex];
  const selectedPrice = room ? Number(room.price) : price;
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();
  const formattedPrice = selectedPrice > 0 ? new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(selectedPrice) : "Pricing to be confirmed";
  const continueHref = isAuthenticated
    ? `/dashboard/profile?package=${encodeURIComponent(packageId)}&payment_plan=${plan}&installments=${count}`
    : `/login?package=${encodeURIComponent(packageId)}&payment_plan=${plan}&installments=${count}`;

  function register() {
    startTransition(async () => {
      try {
        const result = await createPilgrimApplication(packageId, plan, count, tier && room ? { tier: tier.name, room: room.label } : undefined);
        if (!result.ok) {
          const detail = result.error === "package_full" ? "This program has reached capacity." : result.error === "package_unavailable" ? "This program is no longer available." : result.error === "profile_incomplete" ? "Complete your Hajj and Umrah profile before registering." : "We couldn’t save your registration. Please try again.";
          toast.error({ title: "Registration not completed", description: detail });
          setConfirm(false);
          return;
        }
        setConfirm(false);
        toast.success({ title: result.existing ? "You’re already registered" : "Program registration received", description: result.existing ? `Your saved plan is ${result.paymentPlan === "installments" ? `${result.installmentCount} monthly installments` : "full payment"}. Review it before recording another transfer.` : `${title} · ${formattedPrice}. Your application and payment plan are ready to review.` });
        router.push(`/dashboard/applications/${result.applicationId}${quoteOnly ? "" : "/pay"}`);
      } catch {
        toast.error({ title: "Registration not completed", description: "We couldn’t reach the server. Check your connection and try again." });
        setConfirm(false);
      }
    });
  }

  return <div className="mt-6 space-y-4 border-t border-[#eee6db] pt-5">
    {tiers.length > 0 && <div className="space-y-3"><div className="text-xs font-semibold">Package<CustomDropdown label="Package" value={String(tierIndex)} onChange={(value) => { setTierIndex(Number(value)); setRoomIndex(0); }} options={tiers.map((item, index) => ({ label: item.name, value: String(index) }))} /></div><div className="text-xs font-semibold">Room option<CustomDropdown label="Room option" value={String(roomIndex)} onChange={(value) => setRoomIndex(Number(value))} options={(tier?.rooms || []).map((item, index) => ({ label: `${item.label} · ${new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(item.price))}`, value: String(index) }))} /></div><p className="text-sm font-semibold text-[#0f5c4d]">Selected price · {formattedPrice}</p></div>}
    {quoteOnly ? <p className="rounded-xl bg-[#f7f1e4] p-3 text-xs leading-5 text-[#705b48]">Register your interest and the Romfawz team will confirm pricing before payment.</p> : <>
    <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#9b7835]">Choose your payment plan</p><p className="mt-1 text-xs leading-5 text-[#897767]">You can review this choice and your program details again in your dashboard.</p></div>
    <div className="grid gap-2"><button type="button" aria-pressed={plan === "full"} onClick={() => setPlan("full")} className={`rounded-xl border p-3 text-left transition ${plan === "full" ? "border-[#0f5c4d] bg-[#f1f8f4] ring-1 ring-[#0f5c4d]/15" : "border-[#e8ded0] hover:bg-[#faf7f1]"}`}><span className="flex items-center justify-between gap-3"><strong className="text-xs text-[#433226]">Full payment</strong>{plan === "full" && <CheckCircle2 size={16} className="text-[#0f5c4d]" />}</span><span className="mt-1 block text-[10px] text-[#897767]">Pay the full program price of {formattedPrice} in one transfer.</span></button>
      <button type="button" aria-pressed={plan === "installments"} onClick={() => setPlan("installments")} className={`rounded-xl border p-3 text-left transition ${plan === "installments" ? "border-[#0f5c4d] bg-[#f1f8f4] ring-1 ring-[#0f5c4d]/15" : "border-[#e8ded0] hover:bg-[#faf7f1]"}`}><span className="flex items-center justify-between gap-3"><strong className="text-xs text-[#433226]">Pay in installments</strong>{plan === "installments" && <CheckCircle2 size={16} className="text-[#0f5c4d]" />}</span><span className="mt-1 block text-[10px] text-[#897767]">Pay in smaller transfers and track confirmed payments and your remaining balance.</span></button>
    </div>
    {plan === "installments" && <div className="text-xs font-semibold text-[#574636]">Number of monthly installments<CustomDropdown label="Number of monthly installments" value={String(count)} onChange={(value) => setCount(Number(value))} options={[2, 3, 4, 5, 6, 8, 10, 12].map((number) => ({ value: String(number), label: `${number} installments · about ${price > 0 ? new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(Math.ceil(selectedPrice / number)) : "amount confirmed later"} each` }))} /><span className="mt-1 block text-[10px] font-normal leading-4 text-[#897767]">This is a suggested schedule. You may make partial transfers; only confirmed payments reduce your balance.</span></div>}
    </>}
    {!canRegister ? <a href={continueHref} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#e3a92f] px-5 py-3 text-sm font-semibold text-[#2b1810] transition hover:bg-[#f3cc6b]">{isAuthenticated ? "Add basic information to register" : "Sign in to continue"}<ArrowRight size={16} /></a> : <button type="button" onClick={() => setConfirm(true)} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#e3a92f] px-5 py-3 text-sm font-semibold text-[#2b1810] transition hover:bg-[#f3cc6b]">{quoteOnly ? "Register interest" : "Register for this program"} <ArrowRight size={16} /></button>}
    {!canRegister && <p className="text-center text-[10px] leading-5 text-[#897767]">{isAuthenticated ? "Save your basic information before registering. Your plan choice will be easy to select again here." : "Your Google sign-in returns you to this program to continue registration."}</p>}
    {returning && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-5 text-emerald-900">Welcome back. Review the program and payment plan, then continue your registration.</p>}
    {confirm && <div className="fixed inset-0 z-[230] flex items-center justify-center bg-[#1d120d]/65 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-labelledby="register-confirm-title" className="w-full max-w-md rounded-2xl border border-[#eadfce] bg-[#fffdf9] p-6 shadow-2xl"><div className="flex items-start justify-between"><span className="flex size-10 items-center justify-center rounded-xl bg-[#f6ecda] text-[#8b6420]"><CheckCircle2 size={19} /></span><button type="button" onClick={() => setConfirm(false)} aria-label="Close dialog" className="rounded-lg p-1.5 text-[#897968] hover:bg-[#f2ece3]"><X size={18} /></button></div><h2 id="register-confirm-title" className="mt-4 font-heading text-xl font-semibold">Review your registration</h2><p className="mt-2 text-sm leading-6 text-[#796958]">{quoteOnly ? <>Register interest in <strong>{title}</strong>. Romfawz will confirm the price before payment.</> : <>Register for <strong>{title}</strong> at <strong>{formattedPrice}</strong> with the <strong>{plan === "full" ? "full payment" : `${count}-part installment`}</strong> plan.</>}</p><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={pending} onClick={() => setConfirm(false)} className="h-11 rounded-xl border border-[#e4d8c8] px-5 text-sm font-semibold text-[#6e5944] hover:bg-[#f7f2e9]">Review details</button><button type="button" disabled={pending} onClick={register} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0f5c4d] px-5 text-sm font-semibold text-white disabled:opacity-70">{pending ? <><LoaderCircle size={16} className="animate-spin" /> Registering…</> : quoteOnly ? "Confirm registration" : "Confirm & continue to payment"}</button></div></section></div>}
  </div>;
}
