"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, LoaderCircle, PencilLine, Save } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import { savePilgrimProfile } from "@/app/dashboard/actions";
import { PrivatePilgrimUpload } from "@/components/dashboard/PrivatePilgrimUpload";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { RomfawzLoader } from "@/components/ui/RomfawzLoader";
import { useToast } from "@/components/ui/ToastProvider";
import { getPilgrimCompletion, hasBasicPilgrimInformation, pilgrimFormSchema, type PilgrimDocumentPaths, type PilgrimFormData } from "@/lib/pilgrim-profile";

type Values = Record<string, string>;
type Field = { name: string; label: string; type?: string; placeholder?: string; required?: boolean; options?: string[]; wide?: boolean };

const personalFields: Field[] = [
  { name: "full_name", label: "Full name as shown on passport", required: true, wide: true },
  { name: "residential_address", label: "Residential address", required: true, wide: true },
  { name: "phone", label: "Telephone number", required: true, type: "tel" },
  { name: "contact_email", label: "Contact email", required: true, type: "email" },
  { name: "occupation", label: "Occupation" }, { name: "nationality", label: "Nationality", required: true },
  { name: "business_address", label: "Business address", wide: true },
  { name: "business_phone", label: "Business telephone", type: "tel" }, { name: "business_email", label: "Business email", type: "email" },
  { name: "marital_status", label: "Marital status", options: ["Single", "Married", "Divorced", "Widowed"], required: true },
  { name: "gender", label: "Gender", options: ["Male", "Female"], required: true },
  { name: "date_of_birth", label: "Date of birth", type: "date", required: true }, { name: "place_of_birth", label: "Place of birth", required: true },
];
const passportFields: Field[] = [
  { name: "passport_number", label: "Passport number", required: true }, { name: "passport_place_of_issue", label: "Place of issue", required: true },
  { name: "passport_issue_date", label: "Date of issue", type: "date", required: true }, { name: "passport_expiry_date", label: "Date of expiry", type: "date", required: true },
];
const nextOfKinFields: Field[] = [
  { name: "next_of_kin_name", label: "Next of kin full name", required: true }, { name: "next_of_kin_phone", label: "Telephone number", type: "tel", required: true },
  { name: "next_of_kin_address", label: "Address", required: true, wide: true }, { name: "next_of_kin_email", label: "Email address", type: "email", required: true },
];
const femaleFields: Field[] = [
  { name: "accompanying_male_name", label: "Name of accompanying male", required: true, wide: true }, { name: "accompanying_male_relationship", label: "Relationship to pilgrim", required: true, wide: true },
  { name: "accompanying_male_phone", label: "Telephone number", type: "tel", required: true }, { name: "accompanying_male_email", label: "Email address", type: "email", required: true },
  { name: "accompanying_male_passport_number", label: "Passport number", required: true }, { name: "accompanying_male_passport_place", label: "Place of issue", required: true },
  { name: "accompanying_male_passport_issue_date", label: "Date of issue", type: "date", required: true }, { name: "accompanying_male_passport_expiry_date", label: "Date of expiry", type: "date", required: true },
];

export function PilgrimProfileForm({ userId, email, initialData, initialDocuments, initialStatus = "draft", reviewNote = null }: { userId: string; email: string; initialData: PilgrimFormData; initialDocuments: PilgrimDocumentPaths; initialStatus?: string; reviewNote?: string | null }) {
  const defaults = useMemo(() => ({ contact_email: email, chronic_condition: "no", ...Object.fromEntries(Object.entries(initialData).map(([key, value]) => [key, String(value ?? "")])), referee1_is_imam: String(initialData.referee1_is_imam ?? "false"), referee2_is_imam: String(initialData.referee2_is_imam ?? "false") }), [email, initialData]);
  const [documents, setDocuments] = useState<PilgrimDocumentPaths>(initialDocuments);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [profileStatus, setProfileStatus] = useState(initialStatus);
  const [editing, setEditing] = useState(!["pending_approval", "approved"].includes(initialStatus));
  const appToast = useToast();
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const { register, control, handleSubmit, getValues, setValue, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(pilgrimFormSchema), defaultValues: defaults });
  const watched = useWatch({ control });
  const form = (watched || defaults) as PilgrimFormData;
  const percent = getPilgrimCompletion(form, documents);
  const chronic = form.chronic_condition === "yes";
  const female = String(form.gender).toLowerCase() === "female";

  function save(intent: "draft" | "complete") {
    if (!editing) return;
    setMessage(null);
    const data = new FormData();
    data.set("form_data", JSON.stringify(getValues()));
    data.set("document_paths", JSON.stringify(documents));
    data.set("intent", intent);
    startTransition(async () => {
      try {
        const result = await savePilgrimProfile(data);
        if (!result.ok) {
          const errors: Record<string, string> = { incomplete: `Your form is ${result.percent ?? percent}% complete. Fill the remaining required details and uploads to submit it.`, document_path: "One of the uploaded files does not belong to this account.", form_data: "Some entries could not be saved. Review the form and try again.", save: "We couldn’t save your profile. Please try again." };
          const text = errors[result.error] || "We couldn’t save your profile.";
          setMessage({ ok: false, text });
          appToast.error({ title: "Profile save failed", description: text });
          return;
        }
        reset(getValues());
        if (result.complete && intent === "complete") {
          setProfileStatus(result.status === "approved" ? "approved" : "pending_approval");
          setEditing(false);
          setMessage(null);
          appToast.success({ title: "Profile submitted successfully", description: "Your information is now awaiting admin review. You can continue using the dashboard." });
        } else if (intent === "complete") {
          const text = `Your profile is ${result.percent}% complete. Complete the remaining required details before submitting for approval.`;
          setMessage({ ok: false, text });
          appToast.error({ title: "Profile needs more information", description: text });
        } else {
          setMessage(null);
          appToast.success({ title: "Draft saved", description: hasBasicPilgrimInformation(getValues(), email) ? "Your dashboard is unlocked. You can finish your profile later." : `Your profile is saved at ${result.percent}% completion.` });
        }
        router.refresh();
      } catch {
        const text = "We couldn’t reach the server to save your profile. Check your connection and try again.";
        setMessage({ ok: false, text });
        appToast.error({ title: "Profile save failed", description: text });
      }
    });
  }

  function requestSubmission() {
    setMessage(null);
    setConfirmSubmit(true);
  }

  function confirmSubmission() {
    setConfirmSubmit(false);
    void handleSubmit(() => save("complete"), () => {
      const text = "Please review the highlighted fields and complete any required uploads before submitting.";
      setMessage({ ok: false, text });
      appToast.error({ title: "Please complete the form", description: text });
    })();
  }

  const fieldClass = "mt-2 h-11 w-full rounded-xl border border-[#e7ded2] bg-white px-3 text-sm text-[#35271d] outline-none transition focus:border-[#bd8c24] focus:ring-2 focus:ring-[#e3a92f]/15";
  const fieldNode = (field: Field) => <label key={field.name} className={`block text-xs font-semibold text-[#574636] ${field.wide ? "sm:col-span-2" : ""}`}>{field.label}{field.required && <span className="ml-1 text-[#a45540]">*</span>}{field.options ? <><input type="hidden" {...register(field.name)} /><CustomDropdown disabled={!editing} label={field.label} value={String(form[field.name] || "")} options={field.options.map((option) => ({ label: option, value: option.toLowerCase() }))} onChange={(value) => setValue(field.name, value, { shouldDirty: true, shouldValidate: true })} /></> : <input disabled={!editing} {...register(field.name)} type={field.type || "text"} className={`${fieldClass} disabled:bg-[#f2eee8] disabled:text-[#938777]`} />}{errors[field.name] && <span className="mt-1 block text-[10px] text-red-700">{errors[field.name]?.message}</span>}</label>;
  const upload = (key: string, label: string, imageOnly = false) => <PrivatePilgrimUpload key={key} userId={userId} name={key} label={label} imageOnly={imageOnly} disabled={!editing} path={documents[key]} onUploaded={(path) => setDocuments((current) => ({ ...current, [key]: path }))} onRemove={() => setDocuments((current) => { const next = { ...current }; delete next[key]; return next; })} />;

  return <form onSubmit={(event) => { event.preventDefault(); requestSubmission(); }} noValidate className="space-y-5">
    {profileStatus === "pending_approval" && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900"><strong className="block">Your profile is awaiting admin approval.</strong>Your dashboard and program registration remain available while the Romfawz team reviews it.</div>}
    {profileStatus === "changes_requested" && <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-xs leading-5 text-orange-900"><strong className="block">Please update your profile and submit it again.</strong>{reviewNote || "The Romfawz team requested an update to your details or documents."}</div>}
    {profileStatus === "approved" && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-5 text-emerald-900">Your profile is approved. If you change and save these details, the updated profile will need another review.</div>}
    <fieldset disabled={!editing} className={`min-w-0 space-y-5 ${!editing ? "opacity-75" : ""}`}>
    <section className="sticky top-2 z-20 rounded-2xl border border-[#eadfce] bg-[#fffdf9]/95 p-4 shadow-sm backdrop-blur"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#94712e]">Profile completion</p><p className="mt-1 text-sm font-semibold text-[#3d2c20]">{percent}% complete</p></div><span className="text-right text-[10px] leading-4 text-[#897767]">Save a draft anytime<br />Continue where you left off</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-[#eee6da]"><div className="h-full rounded-full bg-gradient-to-r from-[#c38f22] to-[#e3a92f] transition-[width] duration-300" style={{ width: `${percent}%` }} /></div></section>

    <section className="rounded-2xl border border-[#eadfce] bg-[#fffdf9] p-5"><h2 className="font-heading text-lg font-semibold text-[#3d2c20]">Start with basic information</h2><p className="mt-2 text-sm leading-6 text-[#806e5e]">Enter your full name, phone number, contact email and nationality in Personal information, then save. You can access all dashboard features and complete the rest later.</p><button type="button" disabled={pending || !hasBasicPilgrimInformation(form, email)} onClick={() => void handleSubmit(() => save("draft"))()} className="mt-3 rounded-xl bg-[#0f5c4d] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">Save basic information</button></section>
    <FormSection number="01" title="Profile picture" description="Upload a clear profile picture. It will appear in your dashboard avatar and can be changed later.">{upload("pilgrim_photo", "Upload your profile picture", true)}</FormSection>
    <FormSection number="02" title="Personal information" description="Enter your details as they appear on your international passport."><div className="grid gap-4 sm:grid-cols-2">{personalFields.map(fieldNode)}</div></FormSection>
    <FormSection number="03" title="Passport information" description="Check the passport dates carefully before saving."><div className="grid gap-4 sm:grid-cols-2">{passportFields.map(fieldNode)}</div><div className="mt-4 space-y-3">{upload("passport_bio_page", "Upload the passport photo / bio-data page")}</div></FormSection>
    <FormSection number="04" title="Next of kin" description="A contact Romfawz can reach in case of an emergency."><div className="grid gap-4 sm:grid-cols-2">{nextOfKinFields.map(fieldNode)}</div></FormSection>
    {female && <FormSection number="05" title="Accompanying male details" description="Required for female pilgrims. Add the details of your accompanying mahram."><div className="grid gap-4 sm:grid-cols-2">{femaleFields.map(fieldNode)}</div></FormSection>}
    <FormSection number={female ? "06" : "05"} title="Health information" description="Let the travel team know about health needs that may affect your journey."><div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold text-[#574636]">Do you have a chronic ailment? <span className="text-[#a45540]">*</span><CustomDropdown disabled={!editing} label="Do you have a chronic ailment?" value={String(form.chronic_condition || "no")} options={[{ label: "No", value: "no" }, { label: "Yes", value: "yes" }]} onChange={(value) => setValue("chronic_condition", value, { shouldDirty: true, shouldValidate: true })} /></label>{chronic && <>{fieldNode({ name: "condition_details", label: "Please give details", required: true })}{fieldNode({ name: "condition_duration", label: "For how long?", required: true })}<label className="block text-xs font-semibold text-[#574636] sm:col-span-2">Details of regular medication <textarea disabled={!editing} {...register("regular_medication")} rows={3} className={`${fieldClass} h-auto py-3 disabled:bg-[#f2eee8] disabled:text-[#938777]`} /></label></>}</div>{chronic && <div className="mt-4">{upload("doctor_travel_permit", "Upload your doctor's permit to travel")}</div>}<div className="mt-4">{upload("vaccination_certificate", "Upload your vaccination certificate")}</div></FormSection>
    <FormSection number={female ? "07" : "06"} title="Referees" description="Add two referees. At least one referee must be an Imam. Upload a clear picture of each referee’s signature below."><div className="mb-4 grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold text-[#574636]">Referee 1 is an Imam?<CustomDropdown disabled={!editing} label="Is referee 1 an Imam?" value={String(form.referee1_is_imam || "false")} options={[{ label: "No", value: "false" }, { label: "Yes", value: "true" }]} onChange={(value) => setValue("referee1_is_imam", value, { shouldDirty: true, shouldValidate: true })} /></label><label className="block text-xs font-semibold text-[#574636]">Referee 2 is an Imam?<CustomDropdown disabled={!editing} label="Is referee 2 an Imam?" value={String(form.referee2_is_imam || "false")} options={[{ label: "No", value: "false" }, { label: "Yes", value: "true" }]} onChange={(value) => setValue("referee2_is_imam", value, { shouldDirty: true, shouldValidate: true })} /></label></div><div className="grid gap-5 lg:grid-cols-2">{[1, 2].map((number) => <div key={number} className="space-y-3 rounded-xl bg-[#faf7f1] p-4"><h3 className="text-xs font-bold text-[#614c37]">Referee {number}</h3><div className="grid gap-3">{fieldNode({ name: `referee${number}_name`, label: "Full name", required: true })}{fieldNode({ name: `referee${number}_address`, label: "Address", required: true })}{fieldNode({ name: `referee${number}_phone`, label: "Telephone number", type: "tel", required: true })}</div>{upload(`referee${number}_signature`, `Upload referee ${number}'s signature picture`, true)}</div>)}</div><p className="mt-4 text-[11px] font-medium text-[#846325]">At least one referee must be identified as an Imam.</p></FormSection>
    <FormSection number={female ? "08" : "07"} title="Signature or thumbprint" description="Upload a clear picture of your handwritten signature or thumbprint. This will be stored privately with your application.">{upload("pilgrim_signature", "Upload your signature picture or thumbprint picture", true)}</FormSection>
    </fieldset>

    {message && <p role={message.ok ? "status" : "alert"} className={`rounded-xl px-4 py-3 text-sm leading-5 ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>{message.text}</p>}
    <div className="sticky bottom-2 z-20 flex flex-col-reverse gap-2 rounded-2xl border border-[#eadfce] bg-[#fffdf9]/95 p-3 shadow-lg backdrop-blur sm:flex-row sm:justify-end">{editing ? <><button type="button" disabled={pending} onClick={() => void handleSubmit(() => save("draft"))()} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e4d8c8] px-5 text-xs font-semibold text-[#6e5944] transition hover:bg-[#f7f2e9] disabled:opacity-60">{pending ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}Save draft</button><button type="submit" disabled={pending || percent < 100} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0f5c4d] px-6 text-xs font-semibold text-white transition hover:bg-[#0b493e] disabled:cursor-not-allowed disabled:opacity-50"><CheckCircle2 size={15} />{pending ? "Submitting" : "Submit for approval"}</button></> : <button type="button" onClick={() => { setEditing(true); setMessage(null); }} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2b1810] px-6 text-xs font-semibold text-white transition hover:bg-[#472c1f]"><PencilLine size={15} />Edit profile</button>}</div>
    {pending && <RomfawzLoader message="Submitting your pilgrim profile for review…" />}
    {confirmSubmit && <div className="fixed inset-0 z-[230] flex items-center justify-center bg-[#1e140f]/55 p-4 backdrop-blur-sm" role="presentation"><section role="dialog" aria-modal="true" aria-labelledby="profile-submit-title" className="w-full max-w-md rounded-2xl border border-[#eadfce] bg-[#fffdf9] p-6 shadow-2xl"><div className="flex size-11 items-center justify-center rounded-xl bg-[#f5ecd9] text-[#9a742b]"><CheckCircle2 size={21} /></div><h2 id="profile-submit-title" className="mt-4 font-heading text-xl font-semibold text-[#35271d]">Submit your profile for approval?</h2><p className="mt-2 text-sm leading-6 text-[#756554]">Please confirm that your details and documents are ready for review. After submission, the form will be read-only while the Romfawz team reviews it. You can still use the rest of your dashboard.</p><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setConfirmSubmit(false)} className="h-11 rounded-xl border border-[#e4d8c8] px-5 text-sm font-semibold text-[#6e5944] hover:bg-[#f7f2e9]">Go back</button><button type="button" onClick={confirmSubmission} className="h-11 rounded-xl bg-[#0f5c4d] px-5 text-sm font-semibold text-white hover:bg-[#0b493e]">Yes, submit for approval</button></div></section></div>}
  </form>;
}

function FormSection({ number, title, description, children }: { number: string; title: string; description: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-[#e9dfd1] bg-white p-5 shadow-[0_8px_22px_-20px_rgba(43,24,16,.35)] sm:p-6"><div className="mb-5 flex gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3ead9] text-[10px] font-bold text-[#95712d]">{number}</span><div><h2 className="font-heading text-base font-semibold text-[#3e2f24]">{title}</h2><p className="mt-1 text-xs leading-5 text-[#897767]">{description}</p></div></div>{children}</section>;
}
