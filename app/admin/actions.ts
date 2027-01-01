"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/admin";
import { discountedPrice, lowestTierPrice, programPricingSchema } from "@/lib/program-pricing";
import { buildRomfawzEmail, sendBrevoEmail } from "@/lib/notifications";

const asText = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

export async function markAdminNotificationReadById(id: string) {
  const { supabase, user } = await requireSuperAdmin();
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return { ok: false as const };
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", parsedId.data).eq("user_id", user.id);
  if (error) return { ok: false as const };
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/notifications");
  return { ok: true as const };
}

export async function markAllAdminNotificationsRead() {
  const { supabase, user } = await requireSuperAdmin();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  if (error) return { ok: false as const };
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/notifications");
  return { ok: true as const };
}

export async function decidePayment(formData: FormData) {
  const admin = await requireSuperAdmin();
  const paymentId = asText(formData, "paymentId");
  const decision = asText(formData, "decision");
  const note = asText(formData, "note");
  const amount = Number(asText(formData, "amount"));
  if (!paymentId || !["confirm", "reject", "needs_info"].includes(decision)) redirect("/admin/payments?error=invalid");

  const { data: payment } = await admin.supabase.from("payments").select("id,reference,status,user_id,payer_name,payer_email,payer_phone,amount_declared,application_id,transfer_date,sender_bank,applications(packages(title,type,price,currency,start_date,end_date))").eq("id", paymentId).maybeSingle();
  if (!payment || !["pending_confirmation", "needs_info"].includes(payment.status)) redirect("/admin/payments?error=unavailable");

  const update = decision === "confirm"
    ? { status: "confirmed", amount_confirmed: Number.isFinite(amount) && amount > 0 ? amount : Number(payment.amount_declared), confirmed_by: admin.user.id, confirmed_at: new Date().toISOString(), admin_note: note || null }
    : decision === "reject"
      ? { status: "rejected", rejection_reason: note, admin_note: note }
      : { status: "needs_info", admin_note: note };
  if ((decision === "reject" || decision === "needs_info") && note.length < 4) redirect(`/admin/payments/${paymentId}?error=message`);
  if (decision === "confirm" && (!Number.isFinite(amount) || amount <= 0)) redirect(`/admin/payments/${paymentId}?error=amount`);

  const { data: changed, error } = await admin.supabase.from("payments").update(update).eq("id", paymentId).in("status", ["pending_confirmation", "needs_info"]).select("id,receipt_number,amount_confirmed").maybeSingle();
  if (error || !changed) redirect("/admin/payments?error=unavailable");

  const { data: recipient } = await admin.supabase.from("profiles").select("full_name,email").eq("id", payment.user_id).maybeSingle();
  const statusText = decision === "confirm" ? `confirmed for ₦${Number(changed.amount_confirmed).toLocaleString("en-NG")}. Receipt: ${changed.receipt_number}.` : decision === "reject" ? `not approved. Reason: ${note}` : `needs more information. Message from our team: ${note}`;
  await admin.supabase.from("notifications").insert({
    user_id: payment.user_id,
    title: decision === "confirm" ? "Payment confirmed" : decision === "reject" ? "Payment update" : "More information needed",
    body: `Payment ${payment.reference} is ${statusText}`,
    entity: "payment",
    entity_id: payment.id,
  });
  const recipientEmail = payment.payer_email || recipient?.email;
  let mailSent = false;
  if (recipientEmail) {
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3100").replace(/\/$/, "");
    const program = payment.applications?.[0]?.packages?.[0];
    const paymentUrl = `${siteUrl}/dashboard/applications/${payment.application_id}`;
    const amountText = `₦${Number(decision === "confirm" ? changed.amount_confirmed : payment.amount_declared).toLocaleString("en-NG")}`;
    const heading = decision === "confirm" ? "Your payment has been confirmed" : decision === "reject" ? "Your payment needs an update" : "More information is needed for your payment";
    const detailRows = [{ label: "Program", value: program?.title || "Hajj or Umrah journey" }, { label: "Amount", value: amountText }, { label: "Payment reference", value: payment.reference }, { label: "Transfer date", value: new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(payment.transfer_date)) }, { label: "Status", value: decision === "confirm" ? "Confirmed" : decision === "reject" ? "Not approved" : "More information requested" }, ...(decision === "confirm" ? [{ label: "Receipt number", value: changed.receipt_number || "Being prepared" }] : [{ label: "Message from Romfawz", value: note }])];
    const result = await sendBrevoEmail({
      to: recipientEmail,
      name: recipient?.full_name || payment.payer_name,
      subject: decision === "confirm" ? "Your Romfawz payment is confirmed" : decision === "reject" ? "An update about your Romfawz payment" : "More information needed for your payment",
      text: `Hello ${recipient?.full_name || payment.payer_name}, your payment reference ${payment.reference} is ${statusText} Sign in to your Romfawz account to see the latest details.`,
      html: buildRomfawzEmail({ heading, greeting: `Assalamu Alaikum ${recipient?.full_name || payment.payer_name},`, message: decision === "confirm" ? `Your bank transfer for ${program?.title || "your program"} has been checked by the Romfawz team and added to your confirmed balance.` : decision === "reject" ? `We could not confirm this transfer. Review the reason below and contact our team if you need help submitting a corrected payment record.` : `The Romfawz team needs a little more information before confirming this transfer. Follow the note below, then contact the team from your dashboard.`, details: detailRows, button: { label: decision === "confirm" ? "Review balance & application" : "Open application & payment", url: paymentUrl }, imageUrl: null }),
    });
    mailSent = result.sent;
  }
  revalidatePath("/admin");
  revalidatePath("/admin/payments");
  revalidatePath(`/admin/payments/${paymentId}`);
  redirect(`/admin/payments/${paymentId}?saved=${decision}&mail=${mailSent ? "sent" : "unavailable"}`);
}

export async function savePackage(formData: FormData) {
  const { supabase } = await requireSuperAdmin();
  const id = asText(formData, "id");
  const type = asText(formData, "type");
  const title = asText(formData, "title");
  const description = asText(formData, "description");
  let tiers: unknown;
  try { tiers = JSON.parse(asText(formData, "tiers") || "[]"); } catch { return { ok: false as const, error: "invalid" }; }
  const pricing = programPricingSchema.safeParse({ mode: asText(formData, "pricingMode"), tiers });
  if (!pricing.success) return { ok: false as const, error: "invalid" };
  const discountInput = asText(formData, "discountPercent") || "0";
  const discount = Number(discountInput);
  if (!/^\d+(\.\d{1,2})?$/.test(discountInput) || !Number.isFinite(discount) || discount < 0 || discount >= 100 || (pricing.data.mode === "quote" && discount > 0)) return { ok: false as const, error: "invalid" };
  const originalPrice = pricing.data.mode === "tiers" ? lowestTierPrice(pricing.data.tiers) : pricing.data.mode === "quote" ? 0 : Number(asText(formData, "price"));
  const price = discountedPrice(originalPrice, discount);
  const imageUrl = asText(formData, "image_url");
  let imageUrls: unknown;
  try { imageUrls = JSON.parse(asText(formData, "image_urls") || "[]"); } catch { return { ok: false as const, error: "invalid" }; }
  const gallery = z.array(z.string().url().startsWith("https://")).max(20).safeParse(imageUrls);
  if (!gallery.success) return { ok: false as const, error: "invalid" };
  const inclusions = asText(formData, "inclusions").split("\n").map((item) => item.trim()).filter(Boolean).slice(0, 12);
  if (title.length < 4 || description.length < 20 || !["hajj", "umrah", "hotel", "visa", "other"].includes(type) || !Number.isFinite(price) || price < 0 || price >= 10000000000 || (pricing.data.mode === "fixed" && price === 0)) return { ok: false as const, error: "invalid" };
  const entry = {
    type, title, description, price, currency: "NGN", pricing_mode: pricing.data.mode, pricing_tiers: pricing.data.mode === "tiers" ? pricing.data.tiers : [], image_url: imageUrl || gallery.data[0] || null, image_urls: gallery.data, inclusions,
    discount_percent: discount, original_price: discount > 0 ? originalPrice : null,
    start_date: asText(formData, "start_date") || null,
    end_date: asText(formData, "end_date") || null,
    duration_days: Number(asText(formData, "duration_days")) || null,
    capacity: Number(asText(formData, "capacity")) || null,
    is_active: formData.get("is_active") === "on" || formData.get("is_active") === "true",
    updated_at: new Date().toISOString(),
  };
  const result = id ? await supabase.from("packages").update(entry).eq("id", id) : await supabase.from("packages").insert(entry);
  if (result.error) return { ok: false as const, error: "save" };
  revalidatePath("/admin/packages");
  revalidatePath("/");
  revalidatePath("/dashboard/packages");
  if (id) {
    revalidatePath(`/programs/${id}`);
    revalidatePath(`/dashboard/packages/${id}`);
  }
  return { ok: true as const };
}

export async function togglePackage(formData: FormData) {
  const { supabase } = await requireSuperAdmin();
  const id = asText(formData, "id");
  const active = asText(formData, "active") === "true";
  const { error } = await supabase.from("packages").update({ is_active: !active, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) redirect("/admin/packages?error=save");
  revalidatePath("/admin/packages"); revalidatePath("/"); revalidatePath("/dashboard/packages");
  if (id) {
    revalidatePath(`/programs/${id}`);
    revalidatePath(`/dashboard/packages/${id}`);
  }
  redirect("/admin/packages?saved=1");
}

export async function deletePackage(formData: FormData) {
  const { supabase } = await requireSuperAdmin();
  const id = asText(formData, "id");
  if (!id) redirect("/admin/packages?error=missing");
  const { data: applications } = await supabase.from("applications").select("id").eq("package_id", id).limit(1);
  if (applications?.length) {
    redirect("/admin/packages?error=in_use");
  }
  const { error } = await supabase.from("packages").delete().eq("id", id);
  if (error) redirect("/admin/packages?error=save");
  revalidatePath("/admin/packages"); revalidatePath("/"); revalidatePath("/dashboard/packages");
  revalidatePath(`/programs/${id}`);
  revalidatePath(`/dashboard/packages/${id}`);
  redirect("/admin/packages?saved=program_deleted");
}

export async function updateApplicationStatus(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const id = asText(formData, "id");
  const status = asText(formData, "status");
  const note = asText(formData, "note");
  const valid = ["submitted", "documents_pending", "under_review", "visa_processing", "approved", "ready_to_travel", "completed", "rejected"];
  if (!valid.includes(status)) redirect("/admin/applications?error=invalid");
  const { data: application } = await supabase.from("applications").select("id,user_id,created_at,packages(title,type,price,currency,start_date,end_date,image_url)").eq("id", id).maybeSingle();
  const { error } = await supabase.from("applications").update({ status, notes: note || null }).eq("id", id);
  if (error) redirect("/admin/applications?error=save");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: `application_${status}`, entity: "application", entity_id: id, details: { note } });
  if (application) {
    const { data: profile } = await supabase.from("profiles").select("full_name,email").eq("id", application.user_id).maybeSingle();
    const body = `Your application status is now ${status.replaceAll("_", " ")}.${note ? ` Note from our team: ${note}` : ""}`;
    await supabase.from("notifications").insert({ user_id: application.user_id, title: status === "approved" ? "Application approved" : "Application update", body, entity: "application", entity_id: id });
    if (profile?.email) {
      const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3100").replace(/\/$/, "");
      const program = application.packages?.[0];
      const applicationUrl = `${siteUrl}/dashboard/applications/${application.id}`;
      const money = (value: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: program?.currency || "NGN", maximumFractionDigits: 0 }).format(value);
      await sendBrevoEmail({ to: profile.email, name: profile.full_name, subject: status === "approved" ? `Application approved · ${program?.title || "Romfawz"}` : `Application update · ${program?.title || "Romfawz"}`, text: `Assalamu Alaikum ${profile.full_name || "Pilgrim"}, ${body} Program: ${program?.title || "Hajj or Umrah journey"}. Application reference: ${application.id.slice(0, 8).toUpperCase()}. Open your application: ${applicationUrl}`, html: buildRomfawzEmail({ heading: status === "approved" ? "Your program application is approved" : "There is an update to your application", greeting: `Assalamu Alaikum ${profile.full_name || "Pilgrim"},`, message: status === "approved" ? `The Romfawz team has approved your application for ${program?.title || "your program"}. You can review the program and continue tracking payments in your dashboard.` : `The Romfawz team updated your application for ${program?.title || "your program"}. Sign in to review the status and any note from our team.`, details: [{ label: "Program", value: program?.title || "Hajj or Umrah journey" }, { label: "Journey type", value: String(program?.type || "Travel").toUpperCase() }, { label: "Program price", value: Number(program?.price || 0) > 0 ? money(Number(program?.price)) : "To be confirmed" }, { label: "Application reference", value: application.id.slice(0, 8).toUpperCase() }, { label: "Current status", value: status.replaceAll("_", " ") }, ...(note ? [{ label: "Message from Romfawz", value: note }] : [])], button: { label: "Review your application", url: applicationUrl }, imageUrl: program?.image_url }) });
    }
  }
  revalidatePath("/admin/applications"); revalidatePath("/admin");
  redirect("/admin/applications?saved=1");
}

export async function saveBankAccount(formData: FormData) {
  const { supabase } = await requireSuperAdmin();
  const id = asText(formData, "id");
  const bank_name = asText(formData, "bank_name");
  const account_name = asText(formData, "account_name");
  const account_number = asText(formData, "account_number").replace(/\s/g, "");
  const instructions = asText(formData, "instructions");
  const is_primary = formData.get("is_primary") === "true";
  if (!bank_name || bank_name.length > 80 || !account_name || account_name.length > 120 || !/^\d{10}$/.test(account_number)) redirect("/admin/settings/bank-accounts?error=invalid");
  if (is_primary) await supabase.from("bank_accounts").update({ is_primary: false }).eq("is_primary", true);
  const record = { bank_name, account_name, account_number, instructions: instructions || null, is_primary, is_active: true };
  const result = id ? await supabase.from("bank_accounts").update(record).eq("id", id) : await supabase.from("bank_accounts").insert(record);
  if (result.error) redirect("/admin/settings/bank-accounts?error=save");
  revalidatePath("/admin/settings/bank-accounts");
  redirect("/admin/settings/bank-accounts?saved=1");
}

export async function toggleBankAccount(formData: FormData) {
  const { supabase } = await requireSuperAdmin();
  const id = asText(formData, "id");
  const active = asText(formData, "active") === "true";
  const { error } = await supabase.from("bank_accounts").update({ is_active: !active }).eq("id", id);
  if (error) redirect("/admin/settings/bank-accounts?error=save");
  revalidatePath("/admin/settings/bank-accounts");
  redirect("/admin/settings/bank-accounts?saved=1");
}

export async function setDocumentStatus(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const id = asText(formData, "id");
  const status = asText(formData, "status");
  if (!id || !["verified", "rejected"].includes(status)) redirect("/admin/documents?error=invalid");
  const { error } = await supabase.from("documents").update({ status }).eq("id", id);
  if (error) redirect("/admin/documents?error=save");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: `document_${status}`, entity: "document", entity_id: id });
  revalidatePath("/admin/documents");
  redirect("/admin/documents?saved=1");
}

export async function updateAdminProfile(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const full_name = asText(formData, "full_name");
  const phone = asText(formData, "phone");
  const country = asText(formData, "country");
  const passport_number = asText(formData, "passport_number");
  const date_of_birth = asText(formData, "date_of_birth");
  const avatar_url = asText(formData, "avatar_url");
  if (full_name.length < 2 || full_name.length > 100 || phone.length > 40 || country.length > 80 || passport_number.length > 40 || avatar_url.length > 2000) redirect("/admin/profile?error=invalid");
  const { error } = await supabase.from("profiles").update({ full_name, phone: phone || null, country: country || null, passport_number: passport_number || null, date_of_birth: date_of_birth || null, avatar_url: avatar_url || null }).eq("id", user.id);
  if (error) redirect("/admin/profile?error=save");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "admin_profile_updated", entity: "profile", entity_id: user.id });
  revalidatePath("/admin", "layout");
  redirect("/admin/profile?saved=profile");
}

export async function reviewPilgrimProfile(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const userId = asText(formData, "userId");
  const decision = asText(formData, "decision");
  const note = asText(formData, "note").slice(0, 1000);
  if (!userId || !["approved", "changes_requested"].includes(decision)) redirect("/admin/customers?error=invalid");
  if (decision === "changes_requested" && note.trim().length < 4) redirect(`/admin/customers/${userId}?error=note_required`);
  const { data: current } = await supabase.from("pilgrim_profiles").select("status,completion_percent").eq("user_id", userId).maybeSingle();
  if (current?.status !== "pending_approval" || current.completion_percent !== 100) redirect(`/admin/customers/${userId}?error=not_pending`);
  const { data: reviewedProfile, error } = await supabase.from("pilgrim_profiles").update({ status: decision, reviewed_at: new Date().toISOString(), reviewed_by: user.id, review_note: note || null }).eq("user_id", userId).eq("status", "pending_approval").select("user_id").maybeSingle();
  if (error || !reviewedProfile) redirect(`/admin/customers/${userId}?error=not_pending`);
  const { data: pilgrim } = await supabase.from("profiles").select("full_name,email").eq("id", userId).maybeSingle();
  const approved = decision === "approved";
  const body = approved
    ? "Your Hajj and Umrah profile has been reviewed and approved. You can continue managing your programs, documents and payments from your dashboard."
    : `The Romfawz team reviewed your profile and requested an update: ${note}`;
  await supabase.from("notifications").insert({ user_id: userId, title: approved ? "Profile approved" : "Profile update requested", body, entity: "pilgrim_profile", entity_id: userId });
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3100").replace(/\/$/, "");
  const profileUrl = `${siteUrl}/dashboard/profile`;
  const emailResult = pilgrim?.email ? await sendBrevoEmail({ to: pilgrim.email, name: pilgrim.full_name, subject: approved ? "Your Romfawz profile has been approved" : "Please update your Romfawz profile", text: `Assalamu Alaikum ${pilgrim.full_name || "Pilgrim"}, ${body} Open your profile and dashboard: ${profileUrl}`, html: buildRomfawzEmail({ heading: approved ? "Your pilgrim profile is approved" : "Please update your pilgrim profile", greeting: `Assalamu Alaikum ${pilgrim.full_name || "Pilgrim"},`, message: approved ? "The Romfawz team has reviewed your submitted Hajj and Umrah information and approved your profile. Your programs, application details, and payment tracking are available in your dashboard." : "The Romfawz team has reviewed your profile and needs you to update the following information before it can be approved.", details: [{ label: "Review outcome", value: approved ? "Approved" : "Changes requested" }, ...(!approved ? [{ label: "Admin note", value: note }] : [])], button: { label: approved ? "Open pilgrim dashboard" : "Review & update profile", url: profileUrl }, imageUrl: null }) }) : { sent: false as const };
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: approved ? "pilgrim_profile_approved" : "pilgrim_profile_changes_requested", entity: "pilgrim_profile", entity_id: userId, details: { note } });
  revalidatePath(`/admin/customers/${userId}`);
  revalidatePath("/admin/customers");
  revalidatePath("/admin/activity");
  revalidatePath("/dashboard", "layout");
  redirect(`/admin/customers/${userId}?saved=${decision}&mail=${emailResult.sent ? "sent" : "unavailable"}`);
}

export async function createAnnouncement(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const title = asText(formData, "title");
  const body = asText(formData, "body");
  if (title.length < 4 || title.length > 120 || body.length < 10 || body.length > 5000) redirect("/admin/announcements?error=invalid");
  const { data: announcement, error } = await supabase.from("announcements").insert({ title, body }).select("id").single();
  if (error || !announcement) redirect("/admin/announcements?error=save");
  const { data: recipients } = await supabase.from("profiles").select("id,full_name,email").eq("role", "customer");
  const people = recipients ?? [];
  if (people.length) {
    const { error: notificationError } = await supabase.from("notifications").insert(people.map((person) => ({ user_id: person.id, title, body, entity: "announcement", entity_id: announcement.id })));
    if (notificationError) redirect("/admin/announcements?error=notification");
    await Promise.all(people.filter((person) => person.email).map((person) => sendBrevoEmail({ to: person.email!, name: person.full_name, subject: title, text: body })));
  }
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "announcement_published", entity: "announcement", entity_id: announcement.id, details: { recipients: people.length } });
  revalidatePath("/admin/announcements");
  revalidatePath("/admin/activity");
  redirect("/admin/announcements?saved=announcement");
}

export async function deleteAnnouncement(formData: FormData) {
  const { supabase, user } = await requireSuperAdmin();
  const id = asText(formData, "id");
  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) redirect("/admin/announcements?error=save");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "announcement_deleted", entity: "announcement", entity_id: id });
  revalidatePath("/admin/announcements");
  revalidatePath("/admin/activity");
  redirect("/admin/announcements?saved=deleted");
}
