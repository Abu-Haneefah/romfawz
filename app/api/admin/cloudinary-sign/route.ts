import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";
import { getSuperAdmin } from "@/lib/admin";

export async function POST(request: Request) {
  const admin = await getSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return NextResponse.json({ error: "Cloudinary is not configured." }, { status: 503 });

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = new URL(request.url).searchParams.get("folder") === "gallery" ? "romfawz/homepage-gallery" : "romfawz/programs";
  const publicId = `program-${randomUUID()}`;
  const params = { folder, public_id: publicId, timestamp, type: "upload" };
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
  const signature = cloudinary.utils.api_sign_request(params, apiSecret);
  return NextResponse.json({ cloudName, apiKey, timestamp, folder, publicId, type: "upload", signature });
}
