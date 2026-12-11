"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, LoaderCircle, Save, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { saveBankAccount } from "@/app/admin/actions";

const schema = z.object({ id: z.string(), bank_name: z.string().trim().min(2, "Enter the bank name.").max(80), account_name: z.string().trim().min(2, "Enter the account name.").max(120), account_number: z.string().regex(/^\d{10}$/, "Enter a 10-digit account number."), instructions: z.string().max(400, "Keep instructions under 400 characters."), is_primary: z.boolean() });
type Values = z.infer<typeof schema>;

export function BankAccountForm({ initial }: { initial?: Partial<Values> }) {
  const [review, setReview] = useState<Values | null>(null);
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { id: initial?.id || "", bank_name: initial?.bank_name || "", account_name: initial?.account_name || "Romfawz Travels and Tours", account_number: initial?.account_number || "", instructions: initial?.instructions || "", is_primary: initial?.is_primary ?? false } });
  const submit = handleSubmit(setReview);
  const confirm = () => {
    if (!review) return;
    const fd = new FormData(); Object.entries(review).forEach(([key, value]) => fd.set(key, String(value)));
    startTransition(() => { void saveBankAccount(fd); });
  };
  const field = "mt-2 h-10 w-full rounded-xl border border-[#e7ded2] bg-white px-3 text-xs outline-none focus:border-[#bd8c24]";
  return <><form onSubmit={(event) => void submit(event)} noValidate className="space-y-4"><input type="hidden" {...register("id")} /><div className="grid gap-3 sm:grid-cols-2"><label className="block text-xs font-semibold">Bank name<input {...register("bank_name")} className={field} />{errors.bank_name && <span className="text-[10px] text-red-700">{errors.bank_name.message}</span>}</label><label className="block text-xs font-semibold">Account name<input {...register("account_name")} className={field} />{errors.account_name && <span className="text-[10px] text-red-700">{errors.account_name.message}</span>}</label></div><label className="block text-xs font-semibold">Account number<input {...register("account_number")} inputMode="numeric" maxLength={10} className={field} />{errors.account_number && <span className="text-[10px] text-red-700">{errors.account_number.message}</span>}</label><label className="block text-xs font-semibold">Transfer instructions<textarea {...register("instructions")} rows={2} className={`${field} h-auto py-2`} placeholder="Add transfer narration or reference instructions" /></label><label className="flex items-center gap-2 text-xs"><input {...register("is_primary")} type="checkbox" className="size-4 accent-[#b9861f]" /> Set as primary account</label><button type="submit" className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#2b1810] text-xs font-semibold text-white hover:bg-[#472c1f]"><Save size={14} /> Review account details</button></form>
  {review && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#1d120d]/65 p-4"><section role="dialog" aria-modal="true" aria-labelledby="bank-confirm-title" className="w-full max-w-sm rounded-2xl bg-[#fffdf9] p-6 shadow-2xl"><div className="flex items-center justify-between"><span className="flex size-10 items-center justify-center rounded-xl bg-[#f6ecda] text-[#8b6420]"><Check size={18} /></span><button onClick={() => setReview(null)} type="button" aria-label="Close" className="rounded-lg p-1.5 text-[#897968] hover:bg-[#f2ece3]"><X size={17} /></button></div><h2 id="bank-confirm-title" className="mt-4 font-heading text-lg font-semibold">Save bank account?</h2><p className="mt-2 text-sm leading-6 text-[#796958]">{review.bank_name} · {review.account_name} · {review.account_number}{review.is_primary ? " — set as primary" : ""}</p><p className="mt-2 text-xs leading-5 text-[#897767]">These details will be shown to authenticated pilgrims making a transfer.</p><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setReview(null)} className="h-10 rounded-xl border border-[#e8ded0] px-4 text-xs">Cancel</button><button type="button" disabled={pending} onClick={confirm} className="flex h-10 items-center gap-2 rounded-xl bg-[#0f5c4d] px-4 text-xs font-semibold text-white disabled:opacity-70">{pending ? <><LoaderCircle size={14} className="animate-spin" /> Saving</> : <><Check size={14} /> Save account</>}</button></div></section></div>}</>;
}
