import { z } from "zod";

export type PilgrimFormData = Record<string, string | boolean>;
export type PilgrimDocumentPaths = Record<string, string>;

export function hasBasicPilgrimInformation(form: PilgrimFormData, accountEmail?: string | null) {
  const value = (key: string) => typeof form[key] === "string" ? form[key].trim() : "";
  return Boolean(value("full_name") && value("nationality") && /^\+?[0-9][0-9\s()-]{6,18}$/.test(value("phone")) && z.string().email().safeParse(value("contact_email") || accountEmail || "").success);
}

export const pilgrimFormSchema = z.record(z.string(), z.string().max(1200, "Keep this answer under 1200 characters.")).superRefine((form, ctx) => {
  const emails = ["contact_email", "business_email", "next_of_kin_email", "accompanying_male_email"];
  for (const key of emails) if (form[key] && !z.string().email().safeParse(form[key]).success) ctx.addIssue({ code: "custom", path: [key], message: "Enter a valid email address." });
  const phones = ["phone", "business_phone", "next_of_kin_phone", "accompanying_male_phone", "referee1_phone", "referee2_phone"];
  for (const key of phones) if (form[key] && !/^\+?[0-9][0-9\s()-]{6,18}$/.test(form[key])) ctx.addIssue({ code: "custom", path: [key], message: "Enter a valid phone number." });
  const dates = ["date_of_birth", "passport_issue_date", "passport_expiry_date", "accompanying_male_passport_issue_date", "accompanying_male_passport_expiry_date"];
  for (const key of dates) if (form[key] && (!/^\d{4}-\d{2}-\d{2}$/.test(form[key]) || !Number.isFinite(Date.parse(form[key])))) ctx.addIssue({ code: "custom", path: [key], message: "Enter a valid date." });
  for (const [start, end] of [["passport_issue_date", "passport_expiry_date"], ["accompanying_male_passport_issue_date", "accompanying_male_passport_expiry_date"]]) if (form[start] && form[end] && form[end] <= form[start]) ctx.addIssue({ code: "custom", path: [end], message: "Expiry date must follow the issue date." });
});

const baseRequired = [
  "full_name", "residential_address", "phone", "contact_email", "nationality", "marital_status", "gender",
  "date_of_birth", "place_of_birth", "passport_number", "passport_place_of_issue", "passport_issue_date", "passport_expiry_date",
  "next_of_kin_name", "next_of_kin_address", "next_of_kin_phone", "next_of_kin_email", "chronic_condition",
  "referee1_name", "referee1_address", "referee1_phone", "referee2_name", "referee2_address", "referee2_phone", "imam_reference",
] as const;

const alwaysRequiredDocuments = ["pilgrim_photo", "passport_bio_page", "vaccination_certificate", "pilgrim_signature"] as const;

export function requiredPilgrimFields(form: PilgrimFormData) {
  const fields: string[] = [...baseRequired];
  if (form.gender === "female") fields.push("accompanying_male_name", "accompanying_male_relationship", "accompanying_male_phone", "accompanying_male_email", "accompanying_male_passport_number", "accompanying_male_passport_place", "accompanying_male_passport_issue_date", "accompanying_male_passport_expiry_date");
  if (form.chronic_condition === "yes") fields.push("condition_details", "condition_duration", "regular_medication");
  return fields;
}

export function getPilgrimCompletion(form: PilgrimFormData, documents: PilgrimDocumentPaths) {
  const requiredFields = requiredPilgrimFields(form);
  const requiredDocuments = [...alwaysRequiredDocuments, "referee1_signature", "referee2_signature", ...(form.chronic_condition === "yes" ? ["doctor_travel_permit"] : [])];
  const required = [...requiredFields, ...requiredDocuments];
  const complete = required.reduce((count, key) => {
    const value = key === "imam_reference" ? hasImamReference(form) : requiredFields.includes(key) ? form[key] : documents[key];
    const filled = typeof value === "boolean" ? value : typeof value === "string" && value.trim().length > 0;
    return count + (filled ? 1 : 0);
  }, 0);
  return Math.round((complete / required.length) * 100);
}

export function hasImamReference(form: PilgrimFormData) {
  return form.referee1_is_imam === true || form.referee2_is_imam === true || form.referee1_is_imam === "true" || form.referee2_is_imam === "true";
}

export function isPilgrimProfileComplete(form: PilgrimFormData, documents: PilgrimDocumentPaths) {
  return getPilgrimCompletion(form, documents) === 100 && hasImamReference(form);
}
