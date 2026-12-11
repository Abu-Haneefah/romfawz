import Link from "next/link";
import { connection } from "next/server";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Banknote, CheckCircle2, CircleDollarSign, Clock3, CreditCard, FileCheck2, Users } from "lucide-react";
import { requireSuperAdmin } from "@/lib/admin";

const money = (value: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);
const date = (value: string) => new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));

export default async function AdminOverview() {
  await connection();
  const { supabase, profile } = await requireSuperAdmin();
  const now = new Date();
  const week = new Date(now.getTime() - 7 * 86400000).toISOString();
  const month = new Date(now); month.setDate(1);
  const chartStart = new Date(month); chartStart.setMonth(chartStart.getMonth() - 11);
  const [users, apps, leads, approved, confirmed, monthConfirmed, pending, payments, balances, queue, pendingProfiles, recentActivity, packages] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
    supabase.from("applications").select("id", { count: "exact", head: true }),
    supabase.from("leads").select("id", { count: "exact", head: true }).gte("created_at", week),
    supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "approved"),
    supabase.from("payments").select("amount_confirmed").eq("status", "confirmed"),
    supabase.from("payments").select("amount_confirmed,confirmed_at").eq("status", "confirmed").gte("confirmed_at", chartStart.toISOString()),
    supabase.from("payments").select("id,amount_declared", { count: "exact" }).in("status", ["pending_confirmation", "needs_info"]),
    supabase.from("payments").select("id", { count: "exact", head: true }),
    supabase.from("application_balances").select("payment_status"),
    supabase.from("payments").select("id,reference,payer_name,amount_declared,transfer_date,status,created_at").in("status", ["pending_confirmation", "needs_info"]).order("created_at", { ascending: true }).limit(5),
    supabase.from("pilgrim_profiles").select("user_id,updated_at").eq("status", "pending_approval").eq("completion_percent", 100).order("updated_at", { ascending: true }).limit(5),
    supabase.from("activity_logs").select("id,action,entity,created_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("packages").select("type,is_active"),
  ]);
  const pendingProfileIds = (pendingProfiles.data ?? []).map((item) => item.user_id);
  const { data: pendingProfileOwners } = pendingProfileIds.length
    ? await supabase.from("profiles").select("id,full_name,email").in("id", pendingProfileIds)
    : { data: [] };
  const pendingProfileNames = new Map((pendingProfileOwners ?? []).map((item) => [item.id, item.full_name || item.email || "Pilgrim"]));
  const totalConfirmed = (confirmed.data ?? []).reduce((sum, row) => sum + Number(row.amount_confirmed || 0), 0);
  const monthlyValues = Array(12).fill(0) as number[];
  for (const row of monthConfirmed.data ?? []) {
    const eventDate = new Date(row.confirmed_at);
    const index = (eventDate.getFullYear() - chartStart.getFullYear()) * 12 + eventDate.getMonth() - chartStart.getMonth();
    if (index >= 0 && index < 12) monthlyValues[index] += Number(row.amount_confirmed || 0);
  }
  const monthlyTotal = monthlyValues[11];
  const maxMonth = Math.max(...monthlyValues, 1);
  const pendingTotal = (pending.data ?? []).reduce((sum, row) => sum + Number(row.amount_declared || 0), 0);
  const attentionItems = [
    ...(queue.data ?? []).map((row) => ({ key: `payment-${row.id}`, href: `/admin/payments/${row.id}`, title: row.payer_name || "Pilgrim", detail: `${row.reference} · ${date(row.transfer_date)}`, trailing: money(Number(row.amount_declared)), status: row.status === "needs_info" ? "Needs info" : "Payment review", updatedAt: new Date(row.created_at).getTime(), kind: "payment" as const })),
    ...(pendingProfiles.data ?? []).map((row) => ({ key: `profile-${row.user_id}`, href: `/admin/customers/${row.user_id}`, title: pendingProfileNames.get(row.user_id) || "Pilgrim", detail: `Hajj & Umrah profile · ${date(row.updated_at)}`, trailing: "", status: "Profile approval", updatedAt: new Date(row.updated_at).getTime(), kind: "profile" as const })),
  ].sort((a, b) => a.updatedAt - b.updatedAt).slice(0, 8);
  const hajjCount = (packages.data ?? []).filter((item) => item.type === "hajj" && item.is_active).length;
  const umrahCount = (packages.data ?? []).filter((item) => item.type === "umrah" && item.is_active).length;
  const paidCount = (balances.data ?? []).filter((item) => item.payment_status === "paid").length;
  const partialCount = (balances.data ?? []).filter((item) => item.payment_status === "partial").length;
  const unpaidCount = (balances.data ?? []).filter((item) => item.payment_status === "unpaid").length;
  const max = Math.max(hajjCount, umrahCount, 1);
  const cards = [
    { label: "Pilgrims", value: users.count ?? 0, foot: "Registered accounts", Icon: Users, tint: "bg-[#f4eddf] text-[#947331]", up: true },
    { label: "Applications", value: apps.count ?? 0, foot: `${approved.count ?? 0} approved`, Icon: FileCheck2, tint: "bg-[#e9f2ee] text-[#28735f]", up: true },
    { label: "New leads · 7 days", value: leads.count ?? 0, foot: "People interested", Icon: CircleDollarSign, tint: "bg-[#f5ebdc] text-[#a1762b]", up: false },
    { label: "Confirmed cash", value: money(totalConfirmed), foot: "Confirmed transfers only", Icon: Banknote, tint: "bg-[#e9f2ee] text-[#28735f]", up: true },
    { label: "Cash pending", value: money(pendingTotal), foot: `${pending.count ?? 0} awaiting review`, Icon: Clock3, tint: "bg-[#f5ebdc] text-[#a1762b]", up: false },
    { label: "Payments recorded", value: payments.count ?? 0, foot: "All payment records", Icon: CreditCard, tint: "bg-[#f4eddf] text-[#947331]", up: true },
  ];
  return <div className="space-y-8">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-[10px] font-semibold uppercase tracking-[.19em] text-[#9c7835]">Overview</p><h1 className="mt-2 font-heading text-2xl font-semibold text-[#33251c] sm:text-3xl">Welcome back, {profile.full_name?.split(" ")[0] || "Admin"}.</h1><p className="mt-2 text-sm text-[#806e5e]">Here is your Romfawz operations snapshot.</p></div><span className="text-xs text-[#887766]">{new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long" }).format(now)}</span></div>
    <section aria-label="Key performance indicators" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">{cards.map(({ label, value, foot, Icon, tint, up }) => <article key={label} className="rounded-2xl border border-[#e9dfd1] bg-white p-4 shadow-[0_8px_22px_-20px_rgba(43,24,16,.35)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-20px_rgba(43,24,16,.4)]"><div className="flex items-center justify-between gap-2"><span className="text-[11px] font-medium leading-4 text-[#806e5e]">{label}</span><span className={`flex size-8 shrink-0 items-center justify-center rounded-xl ${tint}`}><Icon size={15} /></span></div><p className="mt-3 truncate font-heading text-xl font-semibold tracking-tight text-[#34271e]">{value}</p><p className="mt-2 flex items-center gap-1 text-[10px] leading-4 text-[#857363]">{up ? <ArrowUpRight size={12} className="shrink-0 text-[#27836a]" /> : <ArrowDownRight size={12} className="shrink-0 text-[#aa7d2d]" />}{foot}</p></article>)}</section>
    <section className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
      <article className="rounded-2xl border border-[#e9dfd1] bg-white p-5 sm:p-6"><div className="flex items-start justify-between gap-3"><div><h2 className="font-heading text-base font-semibold">Program split &amp; payment status</h2><p className="mt-1 text-xs text-[#897767]">Active journeys and manual payment review</p></div><Link href="/admin/packages" className="text-xs font-semibold text-[#8f6c28] hover:underline">Manage programs</Link></div>
        <div className="mt-7 grid gap-8 sm:grid-cols-2"><div><p className="mb-4 text-[10px] font-semibold uppercase tracking-[.15em] text-[#9c8977]">Active programs</p><div className="space-y-4">{[["Hajj", hajjCount, "bg-[#3f271b]"], ["Umrah", umrahCount, "bg-[#e3a92f]"]].map(([label, count, color]) => <div key={String(label)}><div className="mb-1.5 flex justify-between text-xs"><span>{label}</span><span className="font-semibold">{count}</span></div><div className="h-2 rounded-full bg-[#f0ebe3]"><div className={`h-2 rounded-full ${color}`} style={{ width: `${Math.max(Number(count) / max * 100, Number(count) ? 10 : 0)}%` }} /></div></div>)}</div></div>
          <div className="rounded-xl bg-[#f8f5ef] p-4"><p className="text-[10px] font-semibold uppercase tracking-[.15em] text-[#9c8977]">Application payment status</p><div className="mt-3 space-y-2 text-xs"><div className="flex justify-between"><span>Fully paid</span><strong>{paidCount}</strong></div><div className="flex justify-between"><span>Partially paid</span><strong>{partialCount}</strong></div><div className="flex justify-between"><span>Unpaid</span><strong>{unpaidCount}</strong></div></div></div>
        </div>
      </article>
      <article className="rounded-2xl border border-[#e9dfd1] bg-white p-5 sm:p-6"><div className="flex items-start justify-between"><div><h2 className="font-heading text-base font-semibold">Revenue snapshot</h2><p className="mt-1 text-xs text-[#897767]">Confirmed payments this month</p></div><span className="flex size-9 items-center justify-center rounded-xl bg-[#e9f2ee] text-[#28735f]"><CreditCard size={17} /></span></div><p className="mt-6 font-heading text-3xl font-semibold">{money(monthlyTotal)}</p><div className="mt-6 flex h-[72px] items-end gap-2" aria-label="Confirmed monthly revenue over the last 12 months">{monthlyValues.map((value, i) => <span key={i} title={`${new Intl.DateTimeFormat("en-NG", { month: "short", year: "numeric" }).format(new Date(chartStart.getFullYear(), chartStart.getMonth() + i, 1))}: ${money(value)}`} className={`flex-1 rounded-t-sm ${i === 11 ? "bg-gold" : "bg-[#eadfcf]"}`} style={{ height: `${Math.max(value / maxMonth * 100, 5)}%` }} />)}</div><div className="mt-2 flex justify-between text-[9px] text-[#9b8977]"><span>{new Intl.DateTimeFormat("en-NG", { month: "short" }).format(chartStart)}</span><span>{new Intl.DateTimeFormat("en-NG", { month: "short" }).format(new Date(chartStart.getFullYear(), chartStart.getMonth() + 5, 1))}</span><span>{new Intl.DateTimeFormat("en-NG", { month: "short" }).format(new Date(chartStart.getFullYear(), chartStart.getMonth() + 11, 1))}</span></div></article>
    </section>
    <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
      <article className="overflow-hidden rounded-2xl border border-[#e9dfd1] bg-white"><div className="flex items-center justify-between gap-3 border-b border-[#eee7dd] p-5 sm:px-6"><div><h2 className="font-heading text-base font-semibold">Needs attention</h2><p className="mt-1 text-xs text-[#897767]">Pilgrim profile approvals and payment reviews</p></div><Link href="/admin/customers" className="rounded-lg border border-[#e6dac9] px-3 py-2 text-[11px] font-semibold text-[#735930] hover:bg-[#faf7f1]">View all</Link></div>
        {attentionItems.length ? <div className="divide-y divide-[#f0ebe4]">{attentionItems.map((item) => <Link key={item.key} href={item.href} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4 transition hover:bg-[#fcfaf6] sm:px-6"><div className="flex min-w-0 items-center gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f6efdf] text-[#98742d]">{item.kind === "profile" ? <FileCheck2 size={16} /> : <Clock3 size={16} />}</span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{item.title}</span><span className="mt-1 block truncate text-[11px] text-[#948271]">{item.detail}</span></span></div><span className="flex items-center gap-4">{item.trailing && <span className="text-sm font-semibold">{item.trailing}</span>}<span className="rounded-full bg-[#fbf0d6] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-[#856222]">{item.status}</span></span></Link>)}</div> : <div className="flex min-h-40 flex-col items-center justify-center p-6 text-center"><CheckCircle2 size={25} className="text-[#27836a]" /><p className="mt-3 text-sm font-medium">You’re all caught up.</p><p className="mt-1 text-xs text-[#8b7969]">New profile submissions and transfers will show here.</p></div>}
      </article>
      <article className="rounded-2xl border border-[#e9dfd1] bg-white p-5 sm:p-6"><div className="flex items-center justify-between"><div><h2 className="font-heading text-base font-semibold">Latest activity</h2><p className="mt-1 text-xs text-[#897767]">Recent changes in your workspace</p></div><Link href="/admin/activity" aria-label="View activity log" className="text-[#89725b] hover:text-[#3f2e22]"><ArrowRight size={17} /></Link></div>
        {(recentActivity.data ?? []).length ? <div className="mt-5 space-y-4">{(recentActivity.data ?? []).map((item) => <div key={item.id} className="flex gap-3"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-gold" /><span className="min-w-0"><span className="block truncate text-xs font-medium capitalize">{item.action.replaceAll("_", " ")}</span><span className="mt-1 block text-[10px] text-[#988675]">{new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}</span></span></div>)}</div> : <div className="mt-5 rounded-xl bg-[#f8f5ef] p-4 text-xs leading-5 text-[#897767]">Admin decisions and payment updates will be listed here.</div>}
      </article>
    </section>
    <p className="text-[10px] text-[#a08f7d]">Activity and payment totals reflect records available in your connected Supabase project.</p>
  </div>;
}
