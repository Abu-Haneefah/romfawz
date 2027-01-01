"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/admin";

const galleryItem = z.object({
  id: z.string().uuid().optional(),
  image_url: z.string().max(2000).refine((url) => /^\/carousel-img\/\d+\.jpeg$/.test(url) || /^https:\/\//.test(url)),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(400),
  sort_order: z.number().int().min(0).max(100000),
  is_published: z.boolean(),
});

function refreshGallery() {
  revalidatePath("/");
  revalidatePath("/admin/gallery");
}

export async function saveGalleryItem(input: unknown) {
  const { supabase } = await requireSuperAdmin();
  const parsed = galleryItem.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { id, ...item } = parsed.data;
  const { error } = id
    ? await supabase.from("homepage_gallery").update(item).eq("id", id)
    : await supabase.from("homepage_gallery").insert(item);
  if (error) return { ok: false };
  refreshGallery();
  return { ok: true };
}

export async function deleteGalleryItem(id: string) {
  const { supabase } = await requireSuperAdmin();
  if (!z.string().uuid().safeParse(id).success) return { ok: false };
  const { error } = await supabase.from("homepage_gallery").delete().eq("id", id);
  if (error) return { ok: false };
  refreshGallery();
  return { ok: true };
}
