"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, LoaderCircle, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { decidePayment } from "@/app/admin/actions";

const schema = z.object({ decision: z.enum(["confirm", "reject", "needs_info"]), amount: z.string(), reason: z.string(), note: z.string() }).superRefine((value, ctx) => {
  if (value.decision === "confirm" && (!Number.isFinite(Number(value.amount)) || Number(value.amount) <= 0)) ctx.addIssue({ code: "custom", path: ["amount"], message: "Enter an amount greater than zero." });
  if (value.decision === "reject" && !value.reason) ctx.addIssue({ code: "custom", path: ["reason"], message: "Choose a reason." });
  if (value.decision === "needs_info" && value.note.trim().length < 4) ctx.addIssue({ code: "custom", path: ["note"], message: "Tell the pilgrim what information is needed." });
});
type Values = z.infer<typeof schema>;

export function PaymentDecisionForm({ paymentId, declaredAmount }: { paymentId: string; declaredAmount: number }) {
  const [decision, setDecision] = useState<Values["decision"] | null>(null);
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { decision: "confirm", amount: String(declaredAmount), reason: "", note: "" } });
  const close = () => { setDecision(null); reset({ decision: "confirm", amount: String(declaredAmount), reason: "", note: "" }); };
  const submit = handleSubmit((values) => {
    const fd = new FormData(); fd.set("paymentId", paymentId); fd.set("decision", values.decision); fd.set("amount", values.amount);
    fd.set("note", values.decision === "reject" ? `${values.reason}${values.note.trim() ? `: ${values.note.trim()}` : ""}` : values.note);
    startTransition(() => { void decidePayment(fd); });
  });
  return <>
    <div className="grid gap-2 sm:grid-cols-3"><button type="button" onClick={() => { setValue("decision", "confirm"); setDecision("confirm"); }} className="h-11 rounded-xl bg-[#0f5c4d] text-xs font-bold uppercase tracking-wide text-white hover:bg-[#0b493e]">Confirm payment</button><button type="button" onClick={() => { setValue("decision", "reject"); setDecision("reject"); }} className="h-11 rounded-xl border border-red-200 bg-red-50 text-xs font-bold uppercase tracking-wide text-red-800 hover:bg-red-100">Reject</button><button type="button" onClick={() => { setValue("decision", "needs_info"); setDecision("needs_info"); }} className="h-11 rounded-xl border border-[#edddb7] bg-[#fff8e9] text-xs font-bold uppercase tracking-wide text-[#87611d] hover:bg-[#fff1cf]">Request more info</button></div>
    {decision && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#1d120d]/65 p-4"><section role="dialog" aria-modal="true" aria-labelledby="payment-decision-title" className="w-full max-w-lg rounded-2xl bg-[#fffdf9] p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#99752e]">Review payment</p><h2 id="payment-decision-title" className="mt-2 font-heading text-xl font-semibold">{decision === "confirm" ? "Confirm this transfer?" : decision === "reject" ? "Reject this transfer?" : "Ask for more information?"}</h2></div><button type="button" onClick={close} aria-label="Close dialog" className="rounded-lg p-1.5 text-[#897968] hover:bg-[#f2ece3]"><X size={18} /></button></div>
      <p className="mt-2 text-sm leading-6 text-[#796958]">{decision === "confirm" ? "This amount will count toward the pilgrim’s balance and a receipt number will be created." : decision === "reject" ? "The reason will be shared with the pilgrim by email when Brevo is configured." : "The message will be shared with the pilgrim so they can follow up."}</p>
      <form onSubmit={(event) => void submit(event)} noValidate className="mt-5 space-y-4"><input type="hidden" {...register("decision")} />
        {decision === "confirm" && <label className="block text-xs font-semibold">Amount confirmed · NGN<input {...register("amount")} inputMode="decimal" className="mt-2 h-11 w-full rounded-xl border border-[#e7ded2] px-3 text-sm outline-none focus:border-[#bd8c24]" />{errors.amount && <span className="mt-1 block text-[11px] text-red-700">{errors.amount.message}</span>}<span className="mt-1 block text-[10px] font-normal text-[#897767]">Declared amount: ₦{declaredAmount.toLocaleString("en-NG")}. Adjust it if the bank credited a different amount.</span></label>}
        {decision === "reject" && <label className="block text-xs font-semibold">Reason<select {...register("reason")} className="mt-2 h-11 w-full rounded-xl border border-[#e7ded2] bg-white px-3 text-sm"><option value="">Select a reason</option><option>Not received in account</option><option>Wrong amount</option><option>Unreadable proof</option><option>Duplicate</option><option>Other</option></select>{errors.reason && <span className="mt-1 block text-[11px] text-red-700">{errors.reason.message}</span>}</label>}
        {(decision === "reject" || decision === "needs_info") && <label className="block text-xs font-semibold">{decision === "reject" ? "Additional message (optional)" : "Message to the pilgrim"}<textarea {...register("note")} rows={3} className="mt-2 w-full rounded-xl border border-[#e7ded2] px-3 py-2 text-sm outline-none focus:border-[#bd8c24]" placeholder={decision === "reject" ? "Add helpful context" : "What should they provide?"} />{errors.note && <span className="mt-1 block text-[11px] text-red-700">{errors.note.message}</span>}</label>}
        {decision === "confirm" && <label className="block text-xs font-semibold">Optional note<textarea {...register("note")} rows={2} className="mt-2 w-full rounded-xl border border-[#e7ded2] px-3 py-2 text-sm outline-none focus:border-[#bd8c24]" placeholder="Private admin note" /></label>}
        <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={close} className="h-10 rounded-xl border border-[#e8ded0] px-4 text-xs font-medium text-[#665342]">Cancel</button><button type="submit" disabled={pending} className={`flex h-10 min-w-36 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold text-white disabled:opacity-70 ${decision === "confirm" ? "bg-[#0f5c4d]" : decision === "reject" ? "bg-[#a33d33]" : "bg-[#9a7125]"}`}>{pending ? <><LoaderCircle size={15} className="animate-spin" /> Saving</> : <><Check size={15} /> Confirm decision</>}</button></div>
      </form>
    </section></div>}
  </>;
}
