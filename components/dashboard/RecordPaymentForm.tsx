"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Copy, FileUp, LoaderCircle, UploadCloud } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { recordPilgrimPayment } from "@/app/dashboard/actions";
import { createClient } from "@/lib/supabase/browser";
import { useToast } from "@/components/ui/ToastProvider";

const schema = z.object({ amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter a valid amount greater than zero."), payer_name: z.string().trim().min(2, "Enter the name on the sending account.").max(120), payer_phone: z.string().trim().regex(/^\+?[0-9][0-9\s()-]{6,18}$/, "Enter a valid phone number."), payer_email: z.union([z.literal(""), z.string().email("Enter a valid email.")]), sender_bank: z.string().trim().min(2, "Choose or enter the sending bank."), transfer_date: z.string().min(1, "Choose the transfer date and time."), message: z.string().max(500, "Keep your message under 500 characters.") }).superRefine((values, ctx) => { if (new Date(values.transfer_date).getTime() > Date.now()) ctx.addIssue({ code: "custom", path: ["transfer_date"], message: "Transfer date cannot be in the future." }); if (Number(values.amount) <= 0) ctx.addIssue({ code: "custom", path: ["amount"], message: "Amount must be greater than zero." }); });
type Values = z.infer<typeof schema>;
type Bank = { id: string; bank_name: string; account_name: string; account_number: string; instructions: string | null; is_primary: boolean };
const bankOptions = ["Access Bank", "Fidelity Bank", "First Bank", "FCMB", "GTBank", "Jaiz Bank", "Moniepoint", "OPay", "Polaris Bank", "Stanbic IBTC", "Sterling Bank", "UBA", "Union Bank", "Wema Bank", "Zenith Bank", "Other"];

export function RecordPaymentForm({ userId, applicationId, reference, banks, profile, balance, paymentPlan, installmentCount }: { userId: string; applicationId: string; reference: string; banks: Bank[]; profile: { name: string; phone: string; email: string }; balance: { price: number; confirmed: number; remaining: number }; paymentPlan: "full" | "installments"; installmentCount: number }) {
  const toast = useToast();
  const suggestedPayment = paymentPlan === "full" ? balance.remaining : Math.min(balance.remaining, Math.ceil(balance.price / Math.max(2, installmentCount)));
  const [bankIndex, setBankIndex] = useState(0);
  const [showBanks, setShowBanks] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [proof, setProof] = useState<{ path: string; hash: string; name: string } | null>(null);
  const [fileError, setFileError] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState("");
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { amount: suggestedPayment > 0 ? String(suggestedPayment) : "", payer_name: profile.name, payer_phone: profile.phone, payer_email: profile.email, sender_bank: "", transfer_date: new Date().toISOString().slice(0, 16), message: "" } });
  const activeBank = banks[bankIndex] || banks[0];
  const field = "mt-2 h-11 w-full rounded-xl border border-[#e7ded2] bg-white px-3 text-sm text-[#35271d] outline-none focus:border-[#bd8c24] focus:ring-2 focus:ring-[#e3a92f]/15";

  async function upload(file?: File) {
    setFileError(""); setProof(null);
    if (!file) return;
    const types = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!types.includes(file.type)) { setFileError("Choose a JPG, PNG, WebP, or PDF proof file."); toast.error({ title: "Unsupported proof file", description: "Choose a JPG, PNG, WebP, or PDF document." }); return; }
    if (file.size > 5 * 1024 * 1024) { setFileError("Payment proof must be 5 MB or smaller."); toast.error({ title: "Proof file is too large", description: "Choose a document no larger than 5 MB." }); return; }
    setUploading(true);
    try {
      const bytes = await file.arrayBuffer();
      const hashBytes = await crypto.subtle.digest("SHA-256", bytes);
      const hash = Array.from(new Uint8Array(hashBytes)).map((value) => value.toString(16).padStart(2, "0")).join("");
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${userId}/${applicationId}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await createClient().storage.from("payment-proofs").upload(path, file, { upsert: false, contentType: file.type });
      if (uploadError) throw uploadError;
      setProof({ path, hash, name: file.name });
      toast.success({ title: "Proof uploaded", description: "Your payment document is stored privately and ready to submit." });
    } catch {
      setFileError("Upload failed. Check your connection and try again.");
      toast.error({ title: "Proof upload failed", description: "Check your connection and try again." });
    } finally { setUploading(false); }
  }

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setCopied(label); window.setTimeout(() => setCopied(""), 1800); toast.success({ title: label === "account" ? "Account number copied" : "Payment reference copied", description: "Paste it into your bank transfer details." }); } catch { setCopied("Copy unavailable"); toast.error({ title: "Couldn’t copy", description: "Please select and copy the text manually." }); }
  }

  function submit(values: Values) {
    setError("");
    if (!activeBank) { setError("There is no active Romfawz bank account available. Please contact support."); toast.error({ title: "Payment account unavailable", description: "Please contact Romfawz support before transferring." }); return; }
    if (!proof) { setFileError("Upload proof of payment before submitting."); toast.error({ title: "Proof of payment required", description: "Upload a screenshot or PDF of your transfer first." }); return; }
    const data = new FormData();
    for (const [key, value] of Object.entries(values)) data.set(key, value);
    data.set("application_id", applicationId); data.set("reference", reference); data.set("bank_account_id", activeBank.id); data.set("proof_path", proof.path); data.set("proof_hash", proof.hash);
    startTransition(async () => {
      try {
        const response = await recordPilgrimPayment(data);
        if (!response.ok) { const text = response.error === "profile_incomplete" ? "Complete your profile before making a payment." : response.error === "application" ? "This application is no longer available." : "We couldn’t record that payment. Check the details and try again."; setError(text); toast.error({ title: "Payment was not recorded", description: text }); return; }
        setResult(response.reference);
        toast.success({ title: "Payment submitted for confirmation", description: `${profile.name}, your transfer of ₦${Number(values.amount).toLocaleString("en-NG")} is recorded. Reference ${response.reference}.` });
      } catch {
        setError("We couldn’t reach the server. Check your connection and try again.");
        toast.error({ title: "Payment was not recorded", description: "We couldn’t reach the server. Check your connection and try again." });
      }
    });
  }

  if (result) return <section role="status" className="rounded-2xl border border-[#d7e8df] bg-white p-8 text-center shadow-sm"><span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#e9f2ee] text-[#28735f]"><CheckCircle2 size={27} /></span><h2 className="mt-4 font-heading text-xl font-semibold">Payment submitted for confirmation</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#796958]">Thank you. Your transfer has been recorded. The Romfawz team will review it and update your dashboard.</p><p className="mt-5 text-[10px] font-bold uppercase tracking-[.16em] text-[#907a5d]">Payment reference</p><p className="mt-1 font-heading text-lg font-semibold text-[#3d2c20]">{result}</p><a href="/dashboard/payments" className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-[#2b1810] px-5 text-xs font-semibold text-white">View payment history</a></section>;

  return <div className="space-y-5">
    {banks.length > 0 ? <section className="rounded-2xl bg-[#2b1810] p-5 text-[#faf5ea] shadow-lg sm:p-6"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#f3cc6b]">Pay to · Romfawz payment account</p>{activeBank && <><h2 className="mt-3 font-heading text-lg font-semibold">{activeBank.bank_name}</h2><p className="mt-1 text-xs text-white/60">{activeBank.account_name}</p><div className="mt-4 flex flex-wrap items-center gap-3"><p className="font-heading text-2xl font-semibold tracking-[.08em] text-white sm:text-3xl">{activeBank.account_number}</p><button type="button" onClick={() => void copy(activeBank.account_number, "account")} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/20 px-3 text-[10px] font-semibold text-[#f3cc6b] hover:bg-white/10"><Copy size={13} />{copied === "account" ? "Copied" : "Copy account"}</button></div>{activeBank.instructions && <p className="mt-3 text-xs leading-5 text-white/65">{activeBank.instructions}</p>}</>}
      <div className="mt-5 rounded-xl border border-white/10 bg-white/[.06] p-4"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-white/55">Your transfer reference</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><strong className="font-heading text-lg text-[#f3cc6b]">{reference || "Preparing reference…"}</strong><button type="button" disabled={!reference} onClick={() => void copy(reference, "reference")} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 px-2.5 text-[9px] font-semibold text-white hover:bg-white/10"><Copy size={12} />{copied === "reference" ? "Copied" : "Copy"}</button></div><p className="mt-2 text-[10px] leading-5 text-white/60">Use this as your transfer narration or remark so we can match your payment quickly.</p></div>
      {banks.length > 1 && <div className="mt-4"><button type="button" onClick={() => setShowBanks((value) => !value)} className="text-[10px] font-semibold text-[#f3cc6b] underline underline-offset-4">{showBanks ? "Hide other accounts" : "Show other accounts"}</button>{showBanks && <div className="mt-3 grid gap-2 sm:grid-cols-2">{banks.map((bank, index) => <button type="button" key={bank.id} onClick={() => setBankIndex(index)} className={`rounded-xl border p-3 text-left ${index === bankIndex ? "border-[#e3a92f] bg-[#e3a92f]/10" : "border-white/10 bg-white/[.04]"}`}><span className="block text-xs font-semibold">{bank.bank_name}{bank.is_primary ? " · Primary" : ""}</span><span className="mt-1 block text-[10px] text-white/60">{bank.account_name} · {bank.account_number}</span></button>)}</div>}</div>}</section> : <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Romfawz has not configured a bank account yet. Please contact support before sending a transfer.</section>}

    <section className="grid gap-3 sm:grid-cols-3">{[["Program price", balance.price], ["Confirmed", balance.confirmed], ["Balance remaining", balance.remaining]].map(([label, amount]) => <article key={String(label)} className="rounded-2xl border border-[#e9dfd1] bg-white p-4"><p className="text-[10px] text-[#897767]">{label}</p><p className="mt-2 font-heading text-lg font-semibold">{new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(Number(amount))}</p></article>)}</section>
    <section className="rounded-2xl border border-[#e9dfd1] bg-[#fffdf9] p-4"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#9b7835]">{paymentPlan === "full" ? "Full payment" : `Installment ${Math.min(installmentCount, Math.floor(balance.confirmed / Math.max(1, Math.ceil(balance.price / Math.max(2, installmentCount)))) + 1)} of ${installmentCount}`}</p><p className="mt-1 text-xs leading-5 text-[#806e5e]">{paymentPlan === "full" ? `Your amount is prefilled with the remaining balance (${new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(balance.remaining)}). You may also record a partial transfer.` : `Suggested installment: ${new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(suggestedPayment)}. Enter a smaller amount if you are paying part of it; confirmed transfers will update your progress.`}</p></section>

    <section className="rounded-2xl border border-[#e9dfd1] bg-white p-5 sm:p-7"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#9b7835]">Record your payment</p><h2 className="mt-2 font-heading text-lg font-semibold">Tell us about your bank transfer</h2><p className="mt-2 text-xs leading-5 text-[#806e5e]">Once you have transferred to the account above, record the payment below so our team can confirm it.</p></div><form onSubmit={(event) => { event.preventDefault(); void handleSubmit(submit, () => toast.error({ title: "Check the payment details", description: "Review the highlighted fields, then submit your transfer again." }))(event); }} noValidate className="mt-5 space-y-4">
      <div className="flex flex-wrap gap-2">{[50000, 100000, 250000].map((amount) => <button type="button" key={amount} onClick={() => setValue("amount", String(amount), { shouldValidate: true })} className="rounded-full border border-[#e6dac8] px-3 py-1.5 text-[10px] font-semibold text-[#765b38] hover:bg-[#faf7f1]">₦{amount.toLocaleString("en-NG")}</button>)}<button type="button" onClick={() => setValue("amount", String(suggestedPayment), { shouldValidate: true })} className="rounded-full border border-[#e6dac8] px-3 py-1.5 text-[10px] font-semibold text-[#765b38] hover:bg-[#faf7f1]">{paymentPlan === "full" ? "Full balance" : "Next installment"}</button><button type="button" onClick={() => setValue("amount", String(balance.remaining), { shouldValidate: true })} className="rounded-full border border-[#e6dac8] px-3 py-1.5 text-[10px] font-semibold text-[#765b38] hover:bg-[#faf7f1]">Remaining balance</button></div>
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold">Amount sent · NGN *<input {...register("amount")} inputMode="decimal" className={field} placeholder="e.g. 100000" />{errors.amount && <span className="mt-1 block text-[10px] text-red-700">{errors.amount.message}</span>}{balance.remaining > 0 && <span className="mt-1 block text-[10px] text-[#9b7428]">If this exceeds your balance, the team will review the difference.</span>}</label><label className="block text-xs font-semibold">Full name on sending account *<input {...register("payer_name")} className={field} />{errors.payer_name && <span className="mt-1 block text-[10px] text-red-700">{errors.payer_name.message}</span>}</label><label className="block text-xs font-semibold">Phone number *<input {...register("payer_phone")} type="tel" className={field} />{errors.payer_phone && <span className="mt-1 block text-[10px] text-red-700">{errors.payer_phone.message}</span>}</label><label className="block text-xs font-semibold">Email address<input {...register("payer_email")} type="email" className={field} />{errors.payer_email && <span className="mt-1 block text-[10px] text-red-700">{errors.payer_email.message}</span>}</label><label className="block text-xs font-semibold">Sending bank *<select {...register("sender_bank")} className={field}><option value="">Choose a bank</option>{bankOptions.map((bank) => <option key={bank}>{bank}</option>)}</select>{errors.sender_bank && <span className="mt-1 block text-[10px] text-red-700">{errors.sender_bank.message}</span>}</label><label className="block text-xs font-semibold">Transfer date and time *<input {...register("transfer_date")} type="datetime-local" className={field} />{errors.transfer_date && <span className="mt-1 block text-[10px] text-red-700">{errors.transfer_date.message}</span>}</label></div>
      <label className="block text-xs font-semibold">Note or message<textarea {...register("message")} rows={3} className={`${field} h-auto py-3`} placeholder="Optional details to help us match your transfer." />{errors.message && <span className="mt-1 block text-[10px] text-red-700">{errors.message.message}</span>}</label>
      <div className="rounded-xl border border-dashed border-[#d9cbb8] bg-[#faf8f3] p-4"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-[#f1e7d6] text-[#967236]"><UploadCloud size={17} /></span><span><strong className="block text-xs font-semibold">Proof of payment *</strong><span className="mt-1 block text-[10px] text-[#887665]">Screenshot or PDF · private · up to 5 MB</span></span></div><label className="mt-3 flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#e4d8c7] bg-white px-3 text-[10px] font-semibold text-[#705b48] hover:bg-[#faf7f1]"><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" disabled={uploading || pending} onChange={(event) => { void upload(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />{uploading ? <><LoaderCircle size={14} className="animate-spin" /> Uploading securely</> : <><FileUp size={14} />{proof ? "Replace proof file" : "Choose proof file"}</>}</label>{proof && <p className="mt-2 flex items-center gap-1.5 text-[10px] text-[#28735f]"><CheckCircle2 size={13} />{proof.name} uploaded privately</p>}{fileError && <p role="alert" className="mt-2 text-[10px] text-red-700">{fileError}</p>}</div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}</p>}
      <button type="submit" disabled={pending || uploading || banks.length === 0} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0f5c4d] px-5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-[#0b493e] disabled:cursor-wait disabled:opacity-60">{pending ? <><LoaderCircle size={15} className="animate-spin" /> Submitting</> : "I have sent this payment"}</button>
      </form></section>
  </div>;
}
