"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, LoaderCircle, Save, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { updateAdminProfile } from "@/app/admin/actions";
import { CloudinaryImageUpload } from "@/components/admin/CloudinaryImageUpload";

const schema = z.object({ full_name: z.string().trim().min(2, "Enter your name.").max(100), phone: z.string().max(40), country: z.string().max(80), passport_number: z.string().max(40), date_of_birth: z.string(), avatar_url: z.string().max(2000) });
type Values = z.infer<typeof schema>;

export function AdminProfileForm({ initial, email }: { initial: { full_name?: string | null; phone?: string | null; country?: string | null; passport_number?: string | null; date_of_birth?: string | null; avatar_url?: string | null }; email: string }) {
  const [review, setReview] = useState<Values | null>(null);
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { full_name: initial.full_name || "", phone: initial.phone || "", country: initial.country || "", passport_number: initial.passport_number || "", date_of_birth: initial.date_of_birth || "", avatar_url: initial.avatar_url || "" } });
  const confirm = () => {
    if (!review) return;
    const data = new FormData();
    Object.entries(review).forEach(([key, value]) => data.set(key, String(value)));
    startTransition(() => { void updateAdminProfile(data); });
  };
  const field = "mt-2 h-11 w-full rounded-xl border border-[#e7ded2] bg-white px-3 text-sm outline-none focus:border-[#bd8c24] focus:ring-2 focus:ring-[#e3a92f]/15";

  return <>
    <form onSubmit={(event) => { event.preventDefault(); void handleSubmit(setReview)(event); }} noValidate className="space-y-5 rounded-2xl border border-[#e9dfd1] bg-white p-5 sm:p-7">
      <input type="hidden" {...register("avatar_url")} />
      <div><h2 className="font-heading text-lg font-semibold">Personal details</h2><p className="mt-1 text-xs text-[#806e5e]">Update the details shown in your admin account menu.</p></div>
      <div><p className="text-xs font-semibold text-[#614d3d]">Profile photo</p><div className="mt-2"><CloudinaryImageUpload purpose="profile" initialUrl={initial.avatar_url || ""} onUploaded={(url) => setValue("avatar_url", url, { shouldDirty: true })} /></div></div>
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold">Full name<input {...register("full_name")} className={field} />{errors.full_name && <span className="mt-1 block text-[11px] text-red-700">{errors.full_name.message}</span>}</label><label className="block text-xs font-semibold">Sign-in email<input value={email} readOnly className={`${field} cursor-not-allowed bg-[#f8f5ef] text-[#897767]`} /><span className="mt-1 block text-[10px] font-normal text-[#93816e]">Email changes require a separate verification step.</span></label></div>
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold">Phone number<input {...register("phone")} className={field} placeholder="+234…" />{errors.phone && <span className="mt-1 block text-[11px] text-red-700">{errors.phone.message}</span>}</label><label className="block text-xs font-semibold">Country<input {...register("country")} className={field} placeholder="Nigeria" />{errors.country && <span className="mt-1 block text-[11px] text-red-700">{errors.country.message}</span>}</label></div>
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold">Passport number<input {...register("passport_number")} className={field} />{errors.passport_number && <span className="mt-1 block text-[11px] text-red-700">{errors.passport_number.message}</span>}</label><label className="block text-xs font-semibold">Date of birth<input {...register("date_of_birth")} type="date" className={field} /></label></div>
      <button type="submit" className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2b1810] text-sm font-semibold text-white transition hover:bg-[#472c1f]"><Save size={16} /> Review profile changes</button>
    </form>
    {review && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#1d120d]/65 p-4"><section role="dialog" aria-modal="true" aria-labelledby="profile-confirm-title" className="w-full max-w-md rounded-2xl bg-[#fffdf9] p-6 shadow-2xl"><div className="flex items-center justify-between"><span className="flex size-10 items-center justify-center rounded-xl bg-[#f6ecda] text-[#8b6420]"><Check size={18} /></span><button type="button" onClick={() => setReview(null)} aria-label="Cancel profile update" className="rounded-lg p-1.5 text-[#897968] hover:bg-[#f2ece3]"><X size={18} /></button></div><h2 id="profile-confirm-title" className="mt-4 font-heading text-lg font-semibold">Update your admin profile?</h2><p className="mt-2 text-sm leading-6 text-[#796958]">Your profile name and contact details will be updated across the admin workspace.</p><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setReview(null)} className="h-10 rounded-xl border border-[#e8ded0] px-4 text-xs">Cancel</button><button type="button" disabled={pending} onClick={confirm} className="flex h-10 items-center gap-2 rounded-xl bg-[#0f5c4d] px-4 text-xs font-semibold text-white disabled:opacity-70">{pending ? <><LoaderCircle size={15} className="animate-spin" /> Saving</> : <><Check size={14} /> Confirm &amp; update</>}</button></div></section></div>}
  </>;
}
