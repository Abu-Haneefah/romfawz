import Link from "next/link";
import { ArrowRight, CreditCard } from "lucide-react";
import { requireCompletePilgrim } from "@/lib/pilgrim";

const money = (amount: number, currency = "NGN") => new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

export default async function PilgrimPaymentsPage() {
  const { supabase, user } = await requireCompletePilgrim();
  const [{ data: applications }, { data: payments }] = await Promise.all([
    supabase.from("applications").select("id,status,package_id,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("payments").select("id,application_id,reference,status,amount_declared,amount_confirmed,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
  ]);
  const packageIds = [...new Set((applications ?? []).map((item) => item.package_id).filter((id): id is string => Boolean(id)))];
  const [{ data: packages }, { data: balances }] = await Promise.all([
    packageIds.length ? supabase.from("packages").select("id,title,price,currency").in("id", packageIds) : Promise.resolve({ data: [] }),
    supabase.from("application_balances").select("application_id,total_price,total_confirmed,balance_remaining").in("application_id", (applications ?? []).map((item) => item.id)),
  ]);
  const packageById = new Map((packages ?? []).map((item) => [item.id, item]));
  const applicationById = new Map((applications ?? []).map((item) => [item.id, item]));
  const balanceByApplication = new Map((balances ?? []).map((item) => [item.application_id, item]));
  const confirmedByApplication = new Map<string, number>();
  for (const payment of payments ?? []) {
    if (payment.status !== "confirmed") continue;
    confirmedByApplication.set(payment.application_id, (confirmedByApplication.get(payment.application_id) ?? 0) + Number(payment.amount_confirmed ?? payment.amount_declared ?? 0));
  }
  const statusClasses: Record<string, string> = { confirmed: "bg-emerald-50 text-emerald-800", rejected: "bg-red-50 text-red-800", needs_info: "bg-amber-50 text-amber-800", pending_confirmation: "bg-[#fbf0d6] text-[#856222]" };

  return <div className="space-y-6">
    <div><p className="text-[10px] font-semibold uppercase tracking-[.19em] text-[#9c7835]">Manual payments</p><h1 className="mt-2 font-heading text-2xl font-semibold text-[#33251c] sm:text-3xl">Payments</h1><p className="mt-2 text-sm text-[#806e5e]">Record bank transfers and follow confirmation from the Romfawz team.</p></div>
    {(applications ?? []).length > 0 && <section className="grid gap-3 sm:grid-cols-2">
      {(applications ?? []).map((application) => {
        const program = application.package_id ? packageById.get(application.package_id) : undefined;
        const balance = balanceByApplication.get(application.id);
        const currency = program?.currency || "NGN";
        const price = Number(balance?.total_price || program?.price || 0);
        const confirmed = Number(balance?.total_confirmed ?? confirmedByApplication.get(application.id) ?? 0);
        const remaining = Number(balance?.balance_remaining ?? Math.max(price - confirmed, 0));
        return <article key={application.id} className="rounded-2xl border border-[#e9dfd1] bg-white p-5">
          <p className="text-[10px] font-medium text-[#897767]">Application {application.id.slice(0, 8).toUpperCase()}</p>
          <h2 className="mt-2 font-heading text-base font-semibold">{program?.title || "Travel program"}</h2>
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#fcfaf6] p-3">
            {[{ label: "Program price", amount: price }, { label: "Confirmed", amount: confirmed }, { label: "Remaining", amount: remaining }].map(({ label, amount }) => <div key={label} className="min-w-0"><p className="text-[9px] text-[#897767]">{label}</p><p className="mt-1 truncate text-[11px] font-semibold text-[#403025]">{money(amount, currency)}</p></div>)}
          </div>
          <Link href={`/dashboard/applications/${application.id}/pay`} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0f5c4d] px-4 text-xs font-semibold text-white">Record a bank transfer <ArrowRight size={14} /></Link>
        </article>;
      })}
    </section>}
    {payments?.length ? <section className="overflow-hidden rounded-2xl border border-[#e9dfd1] bg-white">
      <div className="border-b border-[#eee7dd] p-5"><h2 className="font-heading text-base font-semibold">Payment history</h2><p className="mt-1 text-xs text-[#897767]">Only confirmed transfers reduce the program balance.</p></div>
      <div className="divide-y divide-[#f0ebe4]">{payments.map((payment) => {
        const application = applicationById.get(payment.application_id);
        const program = application?.package_id ? packageById.get(application.package_id) : undefined;
        const balance = balanceByApplication.get(payment.application_id);
        const currency = program?.currency || "NGN";
        const paidAmount = payment.status === "confirmed" ? Number(payment.amount_confirmed ?? payment.amount_declared) : Number(payment.amount_declared);
        const totalPrice = Number(balance?.total_price || program?.price || 0);
        const confirmed = Number(balance?.total_confirmed ?? confirmedByApplication.get(payment.application_id) ?? 0);
        const remaining = Number(balance?.balance_remaining ?? Math.max(totalPrice - confirmed, 0));
        return <article key={payment.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f5edda] text-[#98732d]"><CreditCard size={15} /></span><span className="min-w-0"><strong className="block truncate text-xs font-semibold">{program?.title || "Travel program"}</strong><span className="mt-1 block truncate text-[10px] text-[#806e5e]">{payment.reference} · Program price {money(totalPrice, currency)}</span><time className="mt-1 block text-[10px] text-[#988675]">{new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(payment.created_at))}</time></span></div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3"><span className="text-right"><strong className="block text-xs">{money(paidAmount, currency)}</strong><span className="mt-1 block text-[9px] text-[#897767]">{payment.status === "confirmed" ? `Balance ${money(remaining, currency)}` : "Not included in confirmed total"}</span></span><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase ${statusClasses[payment.status] || "bg-[#fbf0d6] text-[#856222]"}`}>{payment.status.replaceAll("_", " ")}</span><Link aria-label={`View ${program?.title || "program"} payment details`} href={`/dashboard/applications/${payment.application_id}`} className="rounded-lg p-2 text-[#806e5e] hover:bg-[#f8f5ef]"><ArrowRight size={15} /></Link></div>
        </article>;
      })}</div>
    </section> : (applications ?? []).length === 0 && <div className="rounded-2xl border border-[#e9dfd1] bg-white p-8 text-center"><CreditCard size={23} className="mx-auto text-[#ad8f52]" /><p className="mt-3 text-sm font-semibold">No payment records yet</p><p className="mt-1 text-xs text-[#887665]">When you register for a program, you can record your bank transfer here.</p></div>}
  </div>;
}
