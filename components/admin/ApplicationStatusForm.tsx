"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Save } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Check, X } from "lucide-react";
import { updateApplicationStatus } from "@/app/admin/actions";

const schema = z.object({ id: z.string().uuid(), status: z.enum(["submitted", "documents_pending", "under_review", "visa_processing", "approved", "ready_to_travel", "completed", "rejected"]), note: z.string().max(1000, "Please keep the note under 1000 characters.") });
type Values = z.infer<typeof schema>;

export function ApplicationStatusForm({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const [review, setReview] = useState<Values | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { id, status: schema.shape.status.parse(status), note: "" } });
  const submit = handleSubmit((values) => setReview(values));
  const confirmUpdate = () => {
    if (!review) return;
    const fd = new FormData(); Object.entries(review).forEach(([key, value]) => fd.set(key, String(value)));
    startTransition(() => { void updateApplicationStatus(fd); });
  };
  return <><form onSubmit={(event) => void submit(event)} noValidate className="flex min-w-[250px] items-center gap-2"><input type="hidden" {...register("id")} /><label className="sr-only" htmlFor={`application-status-${id}`}>Application status</label><select id={`application-status-${id}`} {...register("status")} className="h-9 min-w-36 rounded-lg border border-[#e7ded2] bg-white px-2 text-[10px] capitalize"><option value="submitted">Submitted</option><option value="documents_pending">Documents pending</option><option value="under_review">Under review</option><option value="visa_processing">Visa processing</option><option value="approved">Approved</option><option value="ready_to_travel">Ready to travel</option><option value="completed">Completed</option><option value="rejected">Rejected</option></select><input {...register("note")} aria-label="Optional note" placeholder="Optional note" className="h-9 min-w-24 rounded-lg border border-[#e7ded2] px-2 text-[10px]" /><button type="submit" className="flex h-9 items-center gap-1 rounded-lg bg-[#2b1810] px-2.5 text-[10px] font-semibold text-white"> <Save size={13} /> Review</button>{errors.status && <span className="sr-only">{errors.status.message}</span>}</form>
    {review && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#1d120d]/65 p-4"><section role="dialog" aria-modal="true" aria-labelledby={`confirm-application-${id}`} className="w-full max-w-sm rounded-2xl bg-[#fffdf9] p-6 shadow-2xl"><div className="flex items-start justify-between"><span className="flex size-10 items-center justify-center rounded-xl bg-[#f6ecda] text-[#8b6420]"><Check size={18} /></span><button type="button" aria-label="Cancel application update" onClick={() => setReview(null)} className="rounded-lg p-1.5 text-[#897968] hover:bg-[#f2ece3]"><X size={18} /></button></div><h2 id={`confirm-application-${id}`} className="mt-4 font-heading text-lg font-semibold">Confirm application update?</h2><p className="mt-2 text-sm leading-6 text-[#796958]">This changes the application to <strong>{review.status.replaceAll("_", " ")}</strong>. If the status is approved, an email will be sent through Brevo when configured.</p><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setReview(null)} className="h-10 rounded-xl border border-[#e8ded0] px-4 text-xs font-medium text-[#665342]">Cancel</button><button type="button" disabled={pending} onClick={confirmUpdate} className="flex h-10 min-w-36 items-center justify-center gap-2 rounded-xl bg-[#0f5c4d] px-4 text-xs font-semibold text-white disabled:opacity-70">{pending ? <><LoaderCircle size={15} className="animate-spin" /> Saving</> : <><Check size={15} /> Confirm update</>}</button></div></section></div>}
  </>;
}
