import { NextResponse, type NextRequest } from "next/server";
import { getSuperAdmin } from "@/lib/admin";

const cell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export async function GET(request: NextRequest) {
  const admin = await getSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const status = request.nextUrl.searchParams.get("status");
  const valid = ["confirmed", "pending_confirmation", "rejected", "needs_info"];
  let query = admin.supabase.from("payments").select("id,reference,receipt_number,user_id,application_id,amount_declared,amount_confirmed,status,sender_bank,transfer_date,confirmed_by,confirmed_at").order("created_at", { ascending: false }).limit(5000);
  if (status && valid.includes(status)) query = query.eq("status", status);
  const { data: payments, error } = await query;
  if (error) return NextResponse.json({ error: "Could not export payments." }, { status: 500 });
  const userIds = [...new Set((payments ?? []).flatMap((item) => [item.user_id, item.confirmed_by].filter(Boolean)))];
  const applicationIds = [...new Set((payments ?? []).map((item) => item.application_id))];
  const [{ data: profiles }, { data: apps }] = await Promise.all([
    userIds.length ? admin.supabase.from("profiles").select("id,full_name,phone").in("id", userIds) : Promise.resolve({ data: [] }),
    applicationIds.length ? admin.supabase.from("applications").select("id,package_id").in("id", applicationIds) : Promise.resolve({ data: [] }),
  ]);
  const packageIds = [...new Set((apps ?? []).map((item) => item.package_id).filter(Boolean))];
  const { data: packages } = packageIds.length ? await admin.supabase.from("packages").select("id,title").in("id", packageIds) : { data: [] };
  const people = new Map((profiles ?? []).map((item) => [item.id, item]));
  const packageNames = new Map((packages ?? []).map((item) => [item.id, item.title]));
  const applicationPackages = new Map((apps ?? []).map((item) => [item.id, item.package_id]));
  const headers = ["Reference", "Receipt no.", "Pilgrim", "Phone", "Package", "Declared amount", "Confirmed amount", "Status", "Bank", "Transfer date", "Confirmed by", "Confirmed at"];
  const rows = (payments ?? []).map((item) => {
    const applicationPackageId = applicationPackages.get(item.application_id);
    return [item.reference, item.receipt_number, people.get(item.user_id)?.full_name, people.get(item.user_id)?.phone, packageNames.get(applicationPackageId), item.amount_declared, item.amount_confirmed, item.status, item.sender_bank, item.transfer_date, people.get(item.confirmed_by)?.full_name, item.confirmed_at].map(cell).join(",");
  });
  const csv = [headers.map(cell).join(","), ...rows].join("\r\n");
  const suffix = status && valid.includes(status) ? `-${status}` : "";
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="romfawz-payments${suffix}.csv"`, "cache-control": "private, no-store" } });
}
