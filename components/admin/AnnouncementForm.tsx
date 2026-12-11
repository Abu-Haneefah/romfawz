"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Megaphone, Send, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createAnnouncement } from "@/app/admin/actions";

const schema = z.object({ title: z.string().trim().min(4, "Use at least 4 characters.").max(120, "Keep the title under 120 characters."), body: z.string().trim().min(10, "Add a little more detail.").max(5000, "Keep the message under 5000 characters.") });
type Values = z.infer<typeof schema>;

export function AnnouncementForm() {
  const [review, setReview] = useState<Values | null>(null);
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { title: "", body: "" } });
  const publish = () => {
    if (!review) return;
    const data = new FormData();
    Object.entries(review).forEach(([key, value]) => data.set(key, value));
    startTransition(() => { void createAnnouncement(data); });
  };
  const field = "mt-2 w-full rounded-xl border border-[#e7ded2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#bd8c24] focus:ring-2 focus:ring-[#e3a92f]/15";
  return <>
    <form onSubmit={(event) => { event.preventDefault(); void handleSubmit(setReview)(event); }} noValidate className="space-y-4 rounded-2xl border border-[#e9dfd1] bg-white p-5 sm:p-6">
      <div><h2 className="font-heading text-base font-semibold">Write an announcement</h2><p className="mt-1 text-xs leading-5 text-[#806e5e]">Publishing sends an in-app notification and a Brevo email to registered pilgrims.</p></div>
      <label className="block text-xs font-semibold">Title<input {...register("title")} className={field} placeholder="Travel preparation update" />{errors.title && <span className="mt-1 block text-[11px] text-red-700">{errors.title.message}</span>}</label>
      <label className="block text-xs font-semibold">Message<textarea {...register("body")} rows={5} className={field} placeholder="Write the update you want pilgrims to receive." />{errors.body && <span className="mt-1 block text-[11px] text-red-700">{errors.body.message}</span>}</label>
      <button type="submit" className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#2b1810] px-4 text-xs font-semibold text-white transition hover:bg-[#472c1f]"><Megaphone size={15} /> Review announcement</button>
    </form>
    {review && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#1d120d]/65 p-4"><section role="dialog" aria-modal="true" aria-labelledby="announcement-confirm-title" className="w-full max-w-lg rounded-2xl bg-[#fffdf9] p-6 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#99752e]">Send announcement</p><h2 id="announcement-confirm-title" className="mt-2 font-heading text-xl font-semibold">Publish to all pilgrims?</h2></div><button type="button" onClick={() => setReview(null)} aria-label="Cancel announcement" className="rounded-lg p-1.5 text-[#897968] hover:bg-[#f2ece3]"><X size={18} /></button></div><p className="mt-3 text-xs font-semibold text-[#604c3a]">{review.title}</p><p className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap text-sm leading-6 text-[#796958]">{review.body}</p><p className="mt-3 rounded-xl bg-[#f8f5ef] p-3 text-[11px] leading-5 text-[#806e5e]">This creates an in-app notification for each registered pilgrim and sends email where Brevo is configured.</p><div className="mt-5 flex justify-end gap-2"><button type="button" disabled={pending} onClick={() => setReview(null)} className="h-10 rounded-xl border border-[#e8ded0] px-4 text-xs font-medium text-[#665342]">Cancel</button><button type="button" disabled={pending} onClick={publish} className="flex h-10 items-center gap-2 rounded-xl bg-[#0f5c4d] px-4 text-xs font-semibold text-white disabled:opacity-70">{pending ? <><LoaderCircle size={15} className="animate-spin" /> Sending</> : <><Send size={14} /> Confirm &amp; publish</>}</button></div></section></div>}
  </>;
}
