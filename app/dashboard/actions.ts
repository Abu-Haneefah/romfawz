"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { buildRomfawzEmail, getAdminRecipientEmails, sendBrevoEmail } from "@/lib/notifications";
import { getPilgrimCompletion, hasBasicPilgrimInformation, isPilgrimProfileComplete, pilgrimFormSchema, type PilgrimDocumentPaths, type PilgrimFormData } from "@/lib/pilgrim-profile";
import { discountedPrice, programPricingSchema } from "@/lib/program-pricing";

const clean = (value: unknown) => typeof value === "string" ? value.trim() : value;

export async function savePilgrimProfile(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  let parsed: unknown;
  let documentsParsed: unknown;
  try {
    parsed = JSON.parse(String(formData.get("form_data") || "{}"));
    documentsParsed = JSON.parse(String(formData.get("document_paths") || "{}"));
  } catch {
    return { ok: false as const, error: "form_data" };
  }
  const dataResult = pilgrimFormSchema.safeParse(parsed);
  const documentsResult = z.record(z.string(), z.string().max(500)).safeParse(documentsParsed);
  if (!dataResult.success || !documentsResult.success) return { ok: false as const, error: "form_data" };
  const data = Object.fromEntries(Object.entries(dataResult.data).map(([key, value]) => [key, clean(value)])) as PilgrimFormData;
  const documentPaths = documentsResult.data as PilgrimDocumentPaths;
  for (const path of Object.values(documentPaths)) if (!path.startsWith(`${user.id}/`)) return { ok: false as const, error: "document_path" };

  const percent = getPilgrimCompletion(data, documentPaths);
  const complete = isPilgrimProfileComplete(data, documentPaths);
  const intent = String(formData.get("intent") || "draft");
  if (intent === "complete" && !complete) return { ok: false as const, error: "incomplete", percent };
  const { data: previous } = await supabase.from("pilgrim_profiles").select("status,form_data,document_paths").eq("user_id", user.id).maybeSingle();
  const unchanged = previous && JSON.stringify(previous.form_data) === JSON.stringify(data) && JSON.stringify(previous.document_paths) === JSON.stringify(documentPaths);
  if (previous?.status === "approved" && unchanged && intent === "draft") return { ok: true as const, percent, complete: true, status: "approved" as const };
  const now = new Date().toISOString();
  const { data: savedProfile, error } = await supabase.from("pilgrim_profiles").upsert({
    user_id: user.id,
    form_data: data,
    document_paths: documentPaths,
    completion_percent: percent,
    status: complete ? "pending_approval" : "draft",
    updated_at: now,
    completed_at: complete ? now : null,
  }).select("status,completion_percent").single();
  if (error || !savedProfile) return { ok: false as const, error: "save" };
  const savedComplete = savedProfile.completion_percent === 100 && ["pending_approval", "approved"].includes(savedProfile.status);
  const basicProfile = {
    full_name: typeof data.full_name === "string" ? data.full_name : null,
    phone: typeof data.phone === "string" ? data.phone : null,
    country: typeof data.nationality === "string" ? data.nationality : null,
    passport_number: typeof data.passport_number === "string" ? data.passport_number : null,
    date_of_birth: typeof data.date_of_birth === "string" && data.date_of_birth ? data.date_of_birth : null,
  };
  await supabase.from("profiles").update(basicProfile).eq("id", user.id);
  if (savedProfile.status === "pending_approval" && (intent === "complete" || !unchanged)) {
    const { data: admins } = await supabase.from("profiles").select("email,full_name").eq("role", "super_admin");
    const recipientEmails = getAdminRecipientEmails(...(admins || []).map((admin) => admin.email));
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3100").replace(/\/$/, "");
    const reviewUrl = `${siteUrl}/admin/customers/${user.id}`;
    const adminEmail = {
      name: "Romfawz Super Admin",
      subject: `Profile submitted for review · ${basicProfile.full_name || user.email || "New pilgrim"}`,
      text: `${basicProfile.full_name || user.email || "A pilgrim"} submitted a complete Hajj and Umrah profile for approval. Profile completion: ${savedProfile.completion_percent}%. Review the submitted details and private documents: ${reviewUrl}`,
      html: buildRomfawzEmail({
        heading: "A pilgrim profile is ready for review",
        greeting: "Romfawz Super Admin,",
        message: `${basicProfile.full_name || user.email || "A pilgrim"} has submitted their Hajj and Umrah profile. Review the submitted information and private documents, then approve the profile or request changes.`,
        details: [
          { label: "Pilgrim", value: basicProfile.full_name || "Name not provided" },
          { label: "Email", value: user.email || "Not provided" },
          { label: "Profile completion", value: `${savedProfile.completion_percent}%` },
          { label: "Review status", value: "Pending approval" },
        ],
        button: { label: "Review pilgrim profile", url: reviewUrl },
        imageUrl: null,
      }),
    };
    await Promise.all(recipientEmails.map((to) => sendBrevoEmail({ ...adminEmail, to })));
  }
  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/profile");
  return { ok: true as const, percent: savedProfile.completion_percent, complete: savedComplete, status: savedProfile.status as "draft" | "pending_approval" | "approved" | "changes_requested" };
}

export async function createPilgrimApplication(packageId: string, paymentPlan: "full" | "installments", installmentCount: number, selection?: { tier: string; room: string }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("pilgrim_profiles").select("form_data").eq("user_id", user.id).maybeSingle();
  if (!profile || !hasBasicPilgrimInformation(profile.form_data as PilgrimFormData || {}, user.email)) return { ok: false as const, error: "profile_incomplete" };
  if (!["full", "installments"].includes(paymentPlan) || (paymentPlan === "installments" && (!Number.isInteger(installmentCount) || installmentCount < 2 || installmentCount > 12))) return { ok: false as const, error: "payment_plan" };
  const { data: pkg } = await supabase.from("packages").select("id,is_active,capacity,title,type,price,currency,start_date,end_date,duration_days,inclusions,image_url,pricing_mode,pricing_tiers,discount_percent,original_price").eq("id", packageId).maybeSingle();
  if (!pkg?.is_active) return { ok: false as const, error: "package_unavailable" };
  let agreedPrice: number | null = pkg.pricing_mode === "quote" ? null : Number(pkg.price);
  if (pkg.pricing_mode === "tiers") {
    const tiers = programPricingSchema.safeParse({ mode: "tiers", tiers: pkg.pricing_tiers });
    const tier = tiers.success ? tiers.data.tiers.find((item) => item.name === selection?.tier) : undefined;
    const room = tier?.rooms.find((item) => item.label === selection?.room);
    if (!room) return { ok: false as const, error: "package_option" };
    agreedPrice = discountedPrice(Number(room.price), Number(pkg.discount_percent || 0));
  }
  if (pkg.pricing_mode !== "quote" && !agreedPrice) return { ok: false as const, error: "quote_required" };
  if (pkg.capacity) {
    const { count } = await supabase.from("applications").select("id", { count: "exact", head: true }).eq("package_id", packageId).neq("status", "rejected");
    if ((count ?? 0) >= pkg.capacity) return { ok: false as const, error: "package_full" };
  }
  const { data: existing } = await supabase.from("applications").select("id,status,payment_plan,installment_count").eq("user_id", user.id).eq("package_id", packageId).not("status", "eq", "rejected").limit(1).maybeSingle();
  if (existing) {
    const { count: paymentCount, error: paymentCountError } = await supabase.from("payments").select("id", { count: "exact", head: true }).eq("application_id", existing.id).eq("user_id", user.id);
    if (paymentCountError) return { ok: false as const, error: "application_save" };
    if (!paymentCount) {
      const { error: planError } = await supabase.from("applications").update({ payment_plan: paymentPlan, installment_count: paymentPlan === "installments" ? installmentCount : null, selected_tier: pkg.pricing_mode === "tiers" ? selection?.tier : null, selected_room: pkg.pricing_mode === "tiers" ? selection?.room : null, agreed_price: agreedPrice }).eq("id", existing.id).eq("user_id", user.id);
      if (planError) return { ok: false as const, error: "application_save" };
      revalidatePath(`/dashboard/applications/${existing.id}`);
    }
    return { ok: true as const, existing: true, applicationId: existing.id, paymentPlan: paymentCount ? existing.payment_plan : paymentPlan, installmentCount: paymentCount ? existing.installment_count : paymentPlan === "installments" ? installmentCount : null };
  }
  const { data: application, error } = await supabase.from("applications").insert({ user_id: user.id, package_id: packageId, payment_plan: paymentPlan, installment_count: paymentPlan === "installments" ? installmentCount : null, selected_tier: pkg.pricing_mode === "tiers" ? selection?.tier : null, selected_room: pkg.pricing_mode === "tiers" ? selection?.room : null, agreed_price: agreedPrice }).select("id").single();
  if (error || !application) return { ok: false as const, error: "application_save" };
  const { data: pilgrim } = await supabase.from("profiles").select("full_name,email").eq("id", user.id).maybeSingle();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3100").replace(/\/$/, "");
  const applicationUrl = `${siteUrl}/dashboard/applications/${application.id}`;
  const packageTitle = pkg.title || "Your travel program";
  const price = agreedPrice;
  const currency = pkg.currency || "NGN";
  const money = (value: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
  const planLabel = paymentPlan === "full" ? "Full payment" : `Installments · ${installmentCount} monthly parts`;
  const dates = pkg.start_date ? `${pkg.start_date}${pkg.end_date ? ` to ${pkg.end_date}` : ""}` : "To be confirmed";
  await supabase.from("notifications").insert({ user_id: user.id, title: "Program registration received", body: `Your registration for ${packageTitle} has been received. Selected payment plan: ${planLabel}.`, entity: "application", entity_id: application.id });
  const applicationDetails = [
    { label: "Program", value: packageTitle },
    { label: "Journey type", value: String(pkg.type || "Travel").toUpperCase() },
    { label: "Program dates", value: dates },
    { label: "Program price", value: price && price > 0 ? money(price) : "Pricing to be confirmed" },
    { label: "Selected payment plan", value: planLabel },
    { label: "Application reference", value: application.id.slice(0, 8).toUpperCase() },
  ];
  const dashboardEmail = buildRomfawzEmail({ heading: "Your program application is ready", greeting: `Assalamu Alaikum ${pilgrim?.full_name || "Pilgrim"},`, message: `We have received your registration for ${packageTitle}. Your application details and selected payment plan are below. Open your dashboard to review the program again, make your first transfer, and follow every payment update.`, details: applicationDetails, button: { label: "Review application & make payment", url: applicationUrl }, imageUrl: pkg.image_url });
  if (user.email) await sendBrevoEmail({ to: user.email, name: pilgrim?.full_name, subject: `Application received · ${packageTitle}`, text: `Assalamu Alaikum ${pilgrim?.full_name || "Pilgrim"}. Your registration for ${packageTitle} is recorded. Program price: ${price ? money(price) : "to be confirmed"}. Dates: ${dates}. Payment plan: ${planLabel}. Review your application: ${applicationUrl}`, html: dashboardEmail });
  const { data: admins } = await supabase.from("profiles").select("email").eq("role", "super_admin");
  const adminRecipients = getAdminRecipientEmails(...(admins || []).map((admin) => admin.email));
  const adminEmail = {
    name: "Romfawz Super Admin",
    subject: `New program registration · ${packageTitle}`,
    text: `${pilgrim?.full_name || user.email || "A pilgrim"} registered for ${packageTitle}. Price: ${price ? money(price) : "to be confirmed"}. Payment plan: ${planLabel}. Review: ${siteUrl}/admin/applications`,
    html: buildRomfawzEmail({
      heading: "New program registration",
      greeting: pilgrim?.full_name || user.email || "A pilgrim",
      message: "A pilgrim has submitted a program registration. Review their application and follow up from the admin workspace.",
      details: [...applicationDetails, { label: "Pilgrim email", value: user.email || "Not provided" }],
      button: { label: "Open admin applications", url: `${siteUrl}/admin/applications` },
      imageUrl: pkg.image_url,
    }),
  };
  await Promise.all(adminRecipients.map((to) => sendBrevoEmail({ ...adminEmail, to })));
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/applications");
  return { ok: true as const, existing: false, applicationId: application.id, paymentPlan, installmentCount: paymentPlan === "installments" ? installmentCount : null };
}

export async function markPilgrimNotificationRead(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const id = String(formData.get("id") || "");
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).eq("user_id", user.id);
  revalidatePath("/dashboard/announcements");
  redirect("/dashboard/announcements?toast=read");
}

export async function markPilgrimNotificationReadById(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false as const };
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return { ok: false as const };
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", parsedId.data).eq("user_id", user.id);
  if (error) return { ok: false as const };
  revalidatePath("/dashboard", "layout");
  return { ok: true as const };
}

export async function markAllPilgrimNotificationsRead() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false as const };
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  if (error) return { ok: false as const };
  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/notifications");
  revalidatePath("/dashboard/announcements");
  return { ok: true as const };
}

export async function sendProfileReviewMessage(userId: string, bodyText: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const body = bodyText.trim().slice(0, 3000);
  if (!body || !userId) return { ok: false as const, error: "empty" };
  const { data: sender } = await supabase.from("profiles").select("role,full_name,email").eq("id", user.id).maybeSingle();
  const isAdmin = sender?.role === "super_admin";
  if (isAdmin) {
    const { data: target } = await supabase.from("profiles").select("id,email,full_name").eq("id", userId).maybeSingle();
    if (!target || target.id === user.id) return { ok: false as const, error: "recipient" };
  } else if (user.id !== userId) {
    return { ok: false as const, error: "recipient" };
  }
  const { data: inserted, error } = await supabase.from("pilgrim_profile_messages").insert({ user_id: userId, author_id: user.id, author_role: isAdmin ? "admin" : "pilgrim", body }).select("id,user_id,author_id,author_role,body,created_at").single();
  if (error || !inserted) return { ok: false as const, error: "save" };
  if (isAdmin) {
    const { data: recipient } = await supabase.from("profiles").select("email,full_name").eq("id", userId).maybeSingle();
    await supabase.from("notifications").insert({ user_id: userId, title: "New comment on your profile", body: `The Romfawz team commented on your Hajj and Umrah profile: ${body.slice(0, 400)}`, entity: "pilgrim_profile", entity_id: userId });
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3100").replace(/\/$/, "");
    const profileUrl = `${siteUrl}/dashboard/profile`;
    if (recipient?.email) await sendBrevoEmail({
      to: recipient.email,
      name: recipient.full_name,
      subject: "New comment on your Romfawz profile",
      text: `Assalamu Alaikum ${recipient.full_name || "Pilgrim"}, the Romfawz team left a comment on your Hajj and Umrah profile: ${body} Open your profile to review it and reply: ${profileUrl}`,
      html: buildRomfawzEmail({
        heading: "A note has been added to your pilgrim profile",
        greeting: `Assalamu Alaikum ${recipient.full_name || "Pilgrim"},`,
        message: "The Romfawz team has left a comment on your Hajj and Umrah profile. Open your profile to read the note and reply to the review team.",
        details: [{ label: "Message from Romfawz", value: body }],
        button: { label: "Open your profile", url: profileUrl },
        imageUrl: null,
      }),
    });
  } else {
    const adminRecipients = getAdminRecipientEmails();
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3100").replace(/\/$/, "");
    const reviewUrl = `${siteUrl}/admin/customers/${userId}`;
    const pilgrimName = sender?.full_name || user.email || "A pilgrim";
    await Promise.all(adminRecipients.map((to) => sendBrevoEmail({
      to,
      name: "Romfawz Admin",
      subject: `Pilgrim replied · ${pilgrimName}`,
      text: `${pilgrimName} replied to the profile review conversation: ${body} Review the conversation: ${reviewUrl}`,
      html: buildRomfawzEmail({
        heading: "A pilgrim replied to a profile review",
        greeting: "Romfawz Admin,",
        message: `${pilgrimName} replied to the Hajj and Umrah profile review. Open the profile to read the reply and continue the conversation.`,
        details: [{ label: "Pilgrim reply", value: body }],
        button: { label: "Review profile conversation", url: reviewUrl },
        imageUrl: null,
      }),
    })));
  }
  revalidatePath(`/admin/customers/${userId}`);
  revalidatePath("/admin/customers");
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/announcements");
  return { ok: true as const, message: inserted };
}

export async function recordPilgrimPayment(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const applicationId = String(formData.get("application_id") || "");
  const reference = String(formData.get("reference") || "");
  const amount = Number(formData.get("amount"));
  const payerName = String(formData.get("payer_name") || "").trim();
  const payerPhone = String(formData.get("payer_phone") || "").trim();
  const payerEmail = String(formData.get("payer_email") || "").trim();
  const senderBank = String(formData.get("sender_bank") || "").trim();
  const bankAccountId = String(formData.get("bank_account_id") || "");
  const transferDate = String(formData.get("transfer_date") || "");
  const message = String(formData.get("message") || "").trim().slice(0, 500);
  const proofPath = String(formData.get("proof_path") || "");
  const proofHash = String(formData.get("proof_hash") || "");
  const profile = await supabase.from("pilgrim_profiles").select("form_data").eq("user_id", user.id).maybeSingle();
  if (!profile.data || !hasBasicPilgrimInformation(profile.data.form_data as PilgrimFormData || {}, user.email)) return { ok: false as const, error: "profile_incomplete" };
  const { data: application } = await supabase.from("applications").select("id,user_id,package_id,packages(title,price)").eq("id", applicationId).eq("user_id", user.id).maybeSingle();
  if (!application) return { ok: false as const, error: "application" };
  const { data: balance } = await supabase.from("application_balances").select("total_price").eq("application_id", applicationId).maybeSingle();
  if (!Number(balance?.total_price)) return { ok: false as const, error: "quote_required" };
  const now = Date.now();
  const transferTime = new Date(transferDate).getTime();
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000000 || payerName.length < 2 || payerName.length > 120 || !/^\+?[0-9][0-9\s()-]{6,18}$/.test(payerPhone) || (payerEmail && !z.string().email().safeParse(payerEmail).success) || !senderBank || !Number.isFinite(transferTime) || transferTime > now || !/^RMF-\d{4}-\d{5}$/.test(reference) || !proofPath.startsWith(`${user.id}/${applicationId}/`) || !/^[a-f0-9]{64}$/i.test(proofHash)) return { ok: false as const, error: "invalid" };
  const { data: account } = await supabase.from("bank_accounts").select("id").eq("id", bankAccountId).eq("is_active", true).maybeSingle();
  if (!account) return { ok: false as const, error: "bank_account" };
  const { data: duplicateProof } = await supabase.from("payments").select("id,reference").eq("proof_path", proofPath).eq("user_id", user.id).maybeSingle();
  if (duplicateProof) return { ok: true as const, reference: duplicateProof.reference, paymentId: duplicateProof.id };
  const { data: inserted, error } = await supabase.from("payments").insert({ reference, application_id: applicationId, user_id: user.id, amount_declared: amount, currency: "NGN", payer_name: payerName, payer_phone: payerPhone, payer_email: payerEmail || null, sender_bank: senderBank, transfer_date: new Date(transferTime).toISOString(), bank_account_id: bankAccountId, message: message || null, proof_path: proofPath, proof_hash: proofHash }).select("id,reference").single();
  if (error || !inserted) return { ok: false as const, error: "save" };
  const packageDetails = application.packages?.[0];
  const packageTitle = packageDetails?.title || "your program";
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3100").replace(/\/$/, "");
  const applicationUrl = `${siteUrl}/dashboard/applications/${applicationId}`;
  await supabase.from("notifications").insert({ user_id: user.id, title: "Payment received for review", body: `Your bank transfer of ₦${amount.toLocaleString("en-NG")} for ${packageTitle} is awaiting confirmation. Reference: ${inserted.reference}.`, entity: "payment", entity_id: inserted.id });
  const recipientEmail = payerEmail || user.email;
  if (recipientEmail) await sendBrevoEmail({ to: recipientEmail, name: payerName, subject: `Payment received · ${packageTitle}`, text: `Assalamu Alaikum ${payerName}. We received your bank transfer details for ${packageTitle}. Declared amount: ₦${amount.toLocaleString("en-NG")}. Payment reference: ${inserted.reference}. Status: pending confirmation. View your application and payment progress: ${applicationUrl}`, html: buildRomfawzEmail({ heading: "Your payment is awaiting confirmation", greeting: `Assalamu Alaikum ${payerName},`, message: `We have received the transfer details you submitted. The payment is now in the Romfawz review queue. It will be added to your confirmed balance after our team verifies the bank transfer.`, details: [{ label: "Program", value: packageTitle }, { label: "Amount declared", value: `₦${amount.toLocaleString("en-NG")}` }, { label: "Payment reference", value: inserted.reference }, { label: "Transfer date", value: new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(transferTime)) }, { label: "Status", value: "Pending confirmation" }], button: { label: "Track this payment", url: applicationUrl }, imageUrl: null }) });
  const { data: admins } = await supabase.from("profiles").select("email").eq("role", "super_admin");
  const adminRecipients = getAdminRecipientEmails(...(admins || []).map((admin) => admin.email));
  const adminEmail = {
    name: "Romfawz Super Admin",
    subject: `Payment pending review · ${inserted.reference}`,
    text: `${payerName} recorded a transfer of ₦${amount.toLocaleString("en-NG")} for ${packageTitle}. Review: ${siteUrl}/admin/payments`,
    html: buildRomfawzEmail({
      heading: "Payment needs review",
      greeting: payerName,
      message: "A pilgrim recorded a bank transfer. Confirm the funds against your bank alert before updating the payment status.",
      details: [
        { label: "Program", value: packageTitle },
        { label: "Amount declared", value: `₦${amount.toLocaleString("en-NG")}` },
        { label: "Payment reference", value: inserted.reference },
        { label: "Sender bank", value: senderBank },
        { label: "Transfer date", value: new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(transferTime)) },
      ],
      button: { label: "Review pending payments", url: `${siteUrl}/admin/payments` },
      imageUrl: null,
    }),
  };
  await Promise.all(adminRecipients.map((to) => sendBrevoEmail({ ...adminEmail, to })));
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/payments");
  revalidatePath(`/dashboard/applications/${applicationId}`);
  return { ok: true as const, reference: inserted.reference, paymentId: inserted.id };
}
