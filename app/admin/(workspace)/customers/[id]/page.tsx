import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CalendarDays, CreditCard, FileCheck2, Mail, Phone, UserRound } from "lucide-react";
import { notFound } from "next/navigation";
import { requireSuperAdmin } from "@/lib/admin";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { ProfileConversation, type ProfileMessage } from "@/components/dashboard/ProfileConversation";
import { reviewPilgrimProfile } from "@/app/admin/actions";

type Props = { params: Promise<{ id: string }> };
const date = (value: string | null) => value ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(value)) : "—";
const money = (value: number | null) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value || 0);

export default async function PilgrimDetailsPage({ params }: Props) {
  const [{ supabase, user }, { id }] = await Promise.all([requireSuperAdmin(), params]);
  const [{ data: pilgrim }, { data: applications }, { data: payments }, { data: documents }, { data: profileSubmission }, { data: profileMessages }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("applications").select("id,status,created_at,package_id").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("payments").select("id,reference,status,amount_declared,amount_confirmed,created_at").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("documents").select("id,type,status,created_at").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("pilgrim_profiles").select("form_data,document_paths,completion_percent,status,updated_at,reviewed_at,review_note").eq("user_id", id).maybeSingle(),
    supabase.from("pilgrim_profile_messages").select("id,user_id,author_id,author_role,body,created_at").eq("user_id", id).order("created_at", { ascending: true }),
  ]);
  if (!pilgrim) notFound();

  const name = pilgrim.full_name || "Pilgrim";
  const initials = name.split(/\s+/).map((part: string) => part[0]).slice(0, 2).join("").toUpperCase();
  const profile = pilgrim as typeof pilgrim & { avatar_url?: string | null; email?: string | null; phone?: string | null; country?: string | null; role?: string | null; created_at?: string | null; gender?: string | null; date_of_birth?: string | null; address?: string | null; next_of_kin_name?: string | null; next_of_kin_phone?: string | null };
  const details = [
    ["Email", profile.email || "Not provided", Mail],
    ["Phone", profile.phone || "Not provided", Phone],
    ["Country", profile.country || "Not provided", UserRound],
    ["Account created", date(profile.created_at || null), CalendarDays],
  ] as const;
  const formData = (profileSubmission?.form_data || {}) as Record<string, unknown>;
  const profilePaths = (profileSubmission?.document_paths || {}) as Record<string, string>;
  const uploadedProfileFiles = await Promise.all(Object.entries(profilePaths).map(async ([key, path]) => {
    const { data } = await supabase.storage.from("documents").createSignedUrl(path, 900);
    return { key, path, url: data?.signedUrl || null };
  }));
  const profileAvatar = uploadedProfileFiles.find((file) => file.key === "pilgrim_photo")?.url || profile.avatar_url;
  const readableField = (key: string) => key.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  const reviewStatus = profileSubmission?.status || "not_started";

  return <div className="space-y-6">
    <Link href="/admin/customers" className="inline-flex items-center gap-2 text-xs font-semibold text-[#78634d] transition hover:text-[#34251c]"><ArrowLeft size={15} /> Back to pilgrims</Link>
    <section className="overflow-hidden rounded-2xl border border-[#e9dfd1] bg-white">
      <div className="h-24 bg-[radial-gradient(ellipse_at_75%_0%,rgba(227,169,47,.28),transparent_45%),linear-gradient(120deg,#2b1810,#63412b)]" />
      <div className="flex flex-col gap-4 px-5 pb-6 sm:flex-row sm:items-end sm:px-7">
        <div className="relative -mt-10 flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-[#f1e7d6] font-heading text-2xl font-semibold text-[#765a34] shadow-sm">{profileAvatar ? <Image src={profileAvatar} alt="Pilgrim profile photo" fill sizes="80px" unoptimized className="object-cover" /> : initials}</div>
        <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9c7835]">Pilgrim profile</p><h1 className="mt-1 truncate font-heading text-2xl font-semibold text-[#34251c]">{name}</h1><p className="mt-1 break-all text-xs text-[#806e5e]">{profile.email || "No email recorded"}</p></div>
        <span className="w-fit rounded-full bg-[#e9f2ee] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[#28735f]">{profile.role === "super_admin" ? "Super admin" : "Pilgrim"}</span>
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Pilgrim details">{details.map(([label, value, Icon]) => <article key={label} className="rounded-2xl border border-[#e9dfd1] bg-white p-4"><div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-[#907c68]"><Icon size={14} className="text-[#a17a2b]" />{label}</div><p className="mt-3 break-words text-sm font-semibold text-[#423226]">{value}</p></article>)}</section>

    {(profile.gender || profile.date_of_birth || profile.address || profile.next_of_kin_name || profile.next_of_kin_phone) && <section className="rounded-2xl border border-[#e9dfd1] bg-white p-5 sm:p-6"><h2 className="font-heading text-base font-semibold">Personal and emergency details</h2><dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[["Gender", profile.gender], ["Date of birth", date(profile.date_of_birth || null)], ["Address", profile.address], ["Next of kin", profile.next_of_kin_name], ["Next of kin phone", profile.next_of_kin_phone]].filter((entry) => entry[1]).map(([label, value]) => <div key={label} className="rounded-xl bg-[#f8f5ef] p-3"><dt className="text-[10px] font-medium text-[#8b7968]">{label}</dt><dd className="mt-1 text-xs font-semibold text-[#49382c]">{value}</dd></div>)}</dl></section>}

    <section className="space-y-5 rounded-2xl border border-[#e9dfd1] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9c7835]">Hajj &amp; Umrah profile review</p><h2 className="mt-2 font-heading text-lg font-semibold">Submitted profile and files</h2><p className="mt-1 text-xs text-[#806e5e]">Review the pilgrim’s submitted answers and private uploads. Pilgrims can continue using their dashboard while review is pending.</p></div><span className={`rounded-full px-3 py-1.5 text-[9px] font-bold uppercase tracking-wide ${reviewStatus === "approved" ? "bg-emerald-50 text-emerald-800" : reviewStatus === "changes_requested" ? "bg-red-50 text-red-800" : reviewStatus === "pending_approval" ? "bg-amber-50 text-amber-900" : "bg-[#f5f0e6] text-[#806e5e]"}`}>{reviewStatus.replaceAll("_", " ")} · {profileSubmission?.completion_percent ?? 0}%</span></div>
      {profileSubmission && <>
        {reviewStatus === "pending_approval" && Number(profileSubmission.completion_percent) === 100 && <div className="flex flex-wrap gap-2"><ConfirmAction action={reviewPilgrimProfile} values={{ userId: id, decision: "approved" }} label="Approve profile" title="Approve this pilgrim profile?" description="The pilgrim will receive an email and dashboard notification confirming approval." /><ConfirmAction action={reviewPilgrimProfile} values={{ userId: id, decision: "changes_requested" }} label="Request changes" title="Ask the pilgrim to update their profile?" description="Add a clear note so the pilgrim knows which details or files to update." tone="quiet"><label className="block text-xs font-semibold text-[#574636]">What should the pilgrim change?<textarea name="note" required minLength={4} maxLength={1000} rows={3} className="mt-2 w-full rounded-xl border border-[#e7ded2] bg-white px-3 py-2 text-sm outline-none focus:border-[#bd8c24]" /></label></ConfirmAction></div>}
        {reviewStatus === "approved" && <button type="button" disabled aria-disabled="true" className="inline-flex min-h-10 cursor-not-allowed items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-xs font-semibold text-emerald-800 opacity-70"><span aria-hidden="true">✓</span> Profile approved</button>}
        {reviewStatus === "changes_requested" && profileSubmission.review_note && <p className="rounded-xl bg-orange-50 p-4 text-xs leading-5 text-orange-900"><strong>Previous review note:</strong> {profileSubmission.review_note}</p>}
        <div><h3 className="text-xs font-bold text-[#574636]">Form answers</h3><dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(formData).filter(([, value]) => value !== "" && value !== null && value !== undefined && value !== false).map(([key, value]) => <div key={key} className="min-w-0 rounded-xl bg-[#f8f5ef] p-3"><dt className="text-[9px] font-medium text-[#8b7968]">{readableField(key)}</dt><dd className="mt-1 break-words text-xs font-semibold text-[#49382c]">{typeof value === "boolean" ? value ? "Yes" : "No" : String(value)}</dd></div>)}</dl>{Object.keys(formData).length === 0 && <p className="mt-2 text-xs text-[#806e5e]">No Hajj and Umrah profile has been submitted yet.</p>}</div>
        <div><h3 className="text-xs font-bold text-[#574636]">Private profile uploads</h3>{uploadedProfileFiles.length ? <ul className="mt-3 grid gap-2 sm:grid-cols-2">{uploadedProfileFiles.map((file) => { const isImage = /\.(jpe?g|png|webp)$/i.test(file.path); return <li key={file.key} className="flex items-center justify-between gap-3 rounded-xl bg-[#f8f5ef] p-3">{file.url && isImage ? <Image src={file.url} alt={`${readableField(file.key)} preview`} width={40} height={40} unoptimized className="size-10 shrink-0 rounded-lg border border-[#e8ded0] object-cover" /> : null}<span className="min-w-0 flex-1 truncate text-xs font-medium text-[#574636]">{readableField(file.key)}</span>{file.url ? <a href={file.url} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg border border-[#e2d6c6] bg-white px-3 py-2 text-[10px] font-semibold text-[#765622]">View file</a> : <span className="text-[10px] text-red-700">Unavailable</span>}</li>; })}</ul> : <p className="mt-2 text-xs text-[#806e5e]">No profile uploads yet.</p>}</div>
      </>}
    </section>
    <ProfileConversation userId={id} currentUserId={user.id} initialMessages={(profileMessages ?? []) as ProfileMessage[]} />

    <section className="grid gap-5 xl:grid-cols-3">
      <Records title="Applications" icon={<FileCheck2 size={17} />} empty="No applications have been submitted." items={(applications ?? []).map((item) => ({ id: item.id, title: `Application ${item.id.slice(0, 8).toUpperCase()}`, status: item.status, date: item.created_at }))} />
      <Records title="Payments" icon={<CreditCard size={17} />} empty="No payments have been submitted." items={(payments ?? []).map((item) => ({ id: item.id, title: item.reference, status: item.status, date: item.created_at, amount: money(Number(item.amount_confirmed ?? item.amount_declared)) }))} />
      <Records title="Documents" icon={<FileCheck2 size={17} />} empty="No documents have been uploaded." items={(documents ?? []).map((item) => ({ id: item.id, title: item.type.replaceAll("_", " "), status: item.status, date: item.created_at }))} />
    </section>
  </div>;
}

function Records({ title, icon, empty, items }: { title: string; icon: React.ReactNode; empty: string; items: { id: string; title: string; status: string; date: string; amount?: string }[] }) {
  return <section className="overflow-hidden rounded-2xl border border-[#e9dfd1] bg-white"><div className="flex items-center gap-2 border-b border-[#eee7dd] px-4 py-4 font-heading text-sm font-semibold text-[#46352a]"><span className="text-[#98732d]">{icon}</span>{title}<span className="ml-auto rounded-full bg-[#f5f0e6] px-2 py-0.5 text-[10px] font-sans text-[#7e6b56]">{items.length}</span></div>{items.length ? <ul className="divide-y divide-[#f0ebe4]">{items.map((item) => <li key={item.id} className="px-4 py-3"><div className="flex items-start justify-between gap-2"><p className="truncate text-xs font-semibold capitalize text-[#48382c]">{item.title}</p><span className="shrink-0 rounded-full bg-[#f7f2e8] px-2 py-0.5 text-[9px] font-semibold capitalize text-[#806e5e]">{item.status.replaceAll("_", " ")}</span></div>{item.amount && <p className="mt-1 text-xs font-semibold text-[#28735f]">{item.amount}</p>}<time className="mt-1 block text-[10px] text-[#998876]">{date(item.date)}</time></li>)}</ul> : <p className="px-4 py-6 text-xs text-[#8b7969]">{empty}</p>}</section>;
}
