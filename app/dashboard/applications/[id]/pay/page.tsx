import Link from "next/link";
import { ArrowLeft, CreditCard } from "lucide-react";
import { notFound } from "next/navigation";
import { RecordPaymentForm } from "@/components/dashboard/RecordPaymentForm";
import { requireBasicPilgrim } from "@/lib/pilgrim";

type Props = { params: Promise<{ id: string }> };
export default async function PilgrimMakePaymentPage({ params }: Props) {
  const [{ supabase, user, profile, pilgrimProfile }, { id }] = await Promise.all([requireBasicPilgrim(), params]);
  const [{ data: application }, { data: banks }, { data: balance }, referenceResult] = await Promise.all([
    supabase.from("applications").select("id,status,package_id,payment_plan,installment_count").eq("id", id).eq("user_id", user.id).maybeSingle(),
    supabase.from("bank_accounts").select("id,bank_name,account_name,account_number,instructions,is_primary").eq("is_active", true).order("is_primary", { ascending: false }),
    supabase.from("application_balances").select("total_price,total_confirmed,total_pending,balance_remaining").eq("application_id", id).maybeSingle(),
    supabase.rpc("next_pilgrim_payment_reference"),
  ]);
  if (!application) notFound();
  if (!Number(balance?.total_price)) return <div className="rounded-2xl bg-white p-6"><p className="text-sm">Your price is awaiting confirmation from Romfawz.</p><Link href={`/dashboard/applications/${id}`} className="mt-3 inline-block text-sm underline">Back to application</Link></div>;
  const { data: program } = application.package_id ? await supabase.from("packages").select("title,price,currency").eq("id", application.package_id).maybeSingle() : { data: null };
  const name = String(pilgrimProfile.formData.full_name || profile.full_name || "");
  const phone = String(pilgrimProfile.formData.phone || profile.phone || "");
  const email = String(pilgrimProfile.formData.contact_email || user.email || "");
  const paymentPlan = application.payment_plan === "installments" ? "installments" : "full";
  const installmentCount = Number(application.installment_count) || 4;
  const programPrice = Number(balance?.total_price ?? 0);
  return <div className="mx-auto max-w-4xl space-y-5"><Link href={`/dashboard/applications/${id}`} className="inline-flex items-center gap-2 text-xs font-semibold text-[#78634d] hover:text-[#34251c]"><ArrowLeft size={15} /> Back to application</Link><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.19em] text-[#9c7835]">Manual bank transfer</p><h1 className="mt-2 flex items-center gap-2 font-heading text-2xl font-semibold text-[#33251c]"><CreditCard size={22} className="text-[#947331]" /> Make a payment</h1><p className="mt-2 text-sm text-[#806e5e]">{program?.title || "Your travel program"}</p><p className="mt-1 text-xs font-semibold text-[#0f5c4d]">Program price: {new Intl.NumberFormat("en-NG", { style: "currency", currency: program?.currency || "NGN", maximumFractionDigits: 0 }).format(programPrice)}</p><p className="mt-1 text-xs font-semibold text-[#0f5c4d]">Selected plan: {paymentPlan === "full" ? "Full payment" : `${installmentCount} monthly installments`}</p></div>{application.package_id && <Link href={`/dashboard/packages/${application.package_id}`} className="inline-flex h-9 items-center justify-center rounded-lg border border-[#e4d8c7] bg-white px-3 text-[10px] font-semibold text-[#705b48]">Review program details</Link>}</div>{referenceResult.error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">Payment references are not configured yet. Apply the latest Supabase migration, then reload this page.</p> : <RecordPaymentForm userId={user.id} applicationId={id} reference={String(referenceResult.data || "")} banks={banks ?? []} profile={{ name, phone, email }} paymentPlan={paymentPlan} installmentCount={installmentCount} balance={{ price: programPrice, confirmed: Number(balance?.total_confirmed ?? 0), remaining: Number(balance?.balance_remaining ?? programPrice) }} />}</div>;
}
