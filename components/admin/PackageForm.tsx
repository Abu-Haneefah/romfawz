"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createPortal } from "react-dom";
import { LoaderCircle, Save } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CloudinaryImageUpload } from "@/components/admin/CloudinaryImageUpload";
import { savePackage } from "@/app/admin/actions";

const schema = z.object({
  id: z.string(), type: z.enum(["hajj", "umrah"]), title: z.string().trim().min(4, "Enter a program title."),
  description: z.string().trim().min(20, "Please add at least 20 characters."),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter a valid NGN amount."),
  start_date: z.string(), end_date: z.string(), duration_days: z.string(), capacity: z.string(),
  inclusions: z.string(), image_url: z.string(), is_active: z.boolean(),
}).refine((value) => !value.start_date || !value.end_date || value.end_date >= value.start_date, { path: ["end_date"], message: "End date must follow start date." });
type Values = z.infer<typeof schema>;
export type PackageFormValues = Values;

export function PackageForm({ initial, onSaved }: { initial?: Partial<Values>; onSaved?: () => void }) {
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<Values | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: {
    id: initial?.id || "", type: initial?.type || "hajj", title: initial?.title || "", description: initial?.description || "", price: initial?.price || "0", start_date: initial?.start_date || "", end_date: initial?.end_date || "", duration_days: initial?.duration_days || "", capacity: initial?.capacity || "", inclusions: initial?.inclusions || "", image_url: initial?.image_url || "", is_active: initial?.is_active ?? true,
  } });
  const submit = handleSubmit((values) => {
    setPendingValues(values);
    setConfirmOpen(true);
  });
  const confirmSubmit = () => {
    if (!pendingValues) return;
    const formData = new FormData();
    Object.entries(pendingValues).forEach(([key, value]) => formData.set(key, String(value)));
    startTransition(async () => {
      const result = await savePackage(formData);
      if (result.ok) {
        const savedValues = pendingValues;
        reset(savedValues.id ? savedValues : { id: "", type: "hajj", title: "", description: "", price: "0", start_date: "", end_date: "", duration_days: "", capacity: "", inclusions: "", image_url: "", is_active: true });
        setConfirmOpen(false);
        setPendingValues(null);
        setToast({ ok: true, text: savedValues.id ? "Program details updated." : "Program saved. The form is ready for another program." });
        onSaved?.();
      } else {
        setConfirmOpen(false);
        setPendingValues(null);
        setToast({ ok: false, text: result.error === "invalid" ? "Please review the program details and try again." : "The program could not be saved. Please try again." });
      }
    });
  };
  const field = "mt-2 h-11 w-full rounded-xl border border-[#e7ded2] bg-white px-3 text-sm outline-none focus:border-[#bd8c24] focus:ring-2 focus:ring-[#e3a92f]/15";
  return <><form onSubmit={(event) => void submit(event)} noValidate className="space-y-5">
    <input type="hidden" {...register("id")} /><input type="hidden" {...register("image_url")} />
    <div><p className="text-xs font-semibold text-[#614d3d]">Program photo</p><div className="mt-2"><CloudinaryImageUpload initialUrl={initial?.image_url} onUploaded={(url) => setValue("image_url", url, { shouldDirty: true })} /></div></div>
    <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold">Journey type<select {...register("type")} className={field}><option value="hajj">Hajj</option><option value="umrah">Umrah</option></select></label><label className="block text-xs font-semibold">Program title<input {...register("title")} className={field} placeholder="Hajj 2027 · Guided group" />{errors.title && <span className="text-xs text-red-700">{errors.title.message}</span>}</label></div>
    <label className="block text-xs font-semibold">Description<textarea {...register("description")} rows={3} className={`${field} h-auto py-3`} placeholder="Describe this travel program." />{errors.description && <span className="text-xs text-red-700">{errors.description.message}</span>}</label>
    <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold">Price in NGN<input {...register("price")} inputMode="decimal" className={field} />{errors.price && <span className="text-xs text-red-700">{errors.price.message}</span>}</label><label className="block text-xs font-semibold">Capacity<input {...register("capacity")} inputMode="numeric" className={field} placeholder="Optional" /></label></div>
    <div className="grid gap-4 sm:grid-cols-3"><label className="block text-xs font-semibold">Start date<input {...register("start_date")} type="date" className={field} /></label><label className="block text-xs font-semibold">End date<input {...register("end_date")} type="date" className={field} />{errors.end_date && <span className="text-xs text-red-700">{errors.end_date.message}</span>}</label><label className="block text-xs font-semibold">Duration · days<input {...register("duration_days")} inputMode="numeric" className={field} placeholder="Optional" /></label></div>
    <label className="block text-xs font-semibold">Inclusions · one per line<textarea {...register("inclusions")} rows={3} className={`${field} h-auto py-3`} placeholder={"Visa assistance\nAccommodation\nGuidance"} /></label>
    <label className="flex items-center gap-3 rounded-xl bg-[#f8f5ef] p-3 text-xs font-medium"><input type="checkbox" {...register("is_active")} className="size-4 accent-[#b9861f]" /> Publish on the public website</label>
    <button type="submit" disabled={pending} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold text-sm font-semibold text-espresso hover:bg-[#efba42] disabled:opacity-70">{pending ? <><LoaderCircle size={16} className="animate-spin" /> Saving</> : <><Save size={16} /> Save program</>}</button>
  </form>{toast && <div role={toast.ok ? "status" : "alert"} className={`fixed bottom-5 right-5 z-[120] max-w-sm rounded-2xl border p-4 text-sm shadow-xl ${toast.ok ? "border-[#d7e8df] bg-[#f5fbf7] text-[#205d49]" : "border-red-200 bg-red-50 text-red-800"}`}>{toast.text}<button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification" className="ml-3 font-semibold">×</button></div>}{confirmOpen && typeof document !== "undefined" && createPortal(<div className="fixed inset-0 z-[110] grid place-items-center overflow-y-auto bg-[#1d120d]/60 p-4 sm:p-6"><section role="dialog" aria-modal="true" aria-labelledby="program-confirm-title" className="my-auto w-full max-w-md rounded-2xl bg-[#fffdf9] p-5 text-[#33251c] shadow-2xl sm:p-6"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b782e]">Confirm program</p><h2 id="program-confirm-title" className="mt-2 font-heading text-xl font-semibold text-espresso">{pendingValues?.id ? "Save program changes?" : "Create this program?"}</h2><p className="mt-3 text-sm leading-6 text-[#796958]">{pendingValues?.title} will be {pendingValues?.is_active ? "published on" : "saved for"} the website.</p><div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={pending} onClick={() => { setConfirmOpen(false); setPendingValues(null); }} className="h-10 w-full rounded-xl border border-[#e8ded0] px-4 text-xs font-medium text-[#665342] sm:w-auto">Cancel</button><button type="button" disabled={pending} onClick={confirmSubmit} className="flex h-10 w-full min-w-32 items-center justify-center gap-2 rounded-xl bg-[#2b1810] px-4 text-xs font-semibold text-white disabled:opacity-70 sm:w-auto">{pending ? <><LoaderCircle size={15} className="animate-spin" /> Saving…</> : "Confirm & save"}</button></div></section></div>, document.body)}</>;
}
