import { NextResponse } from "next/server";
import { getSuperAdmin } from "@/lib/admin";

const cell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export async function GET() {
  const admin = await getSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await admin.supabase.from("leads").select("name,email,phone,service,preferred_period,message,created_at").order("created_at", { ascending: false }).limit(5000);
  if (error) return NextResponse.json({ error: "Could not export leads." }, { status: 500 });
  const columns = ["name", "email", "phone", "service", "preferred_period", "message", "created_at"] as const;
  const csv = [columns.map(cell).join(","), ...(data ?? []).map((row) => columns.map((column) => cell(row[column])).join(","))].join("\r\n");
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=romfawz-leads.csv", "cache-control": "private, no-store" } });
}
