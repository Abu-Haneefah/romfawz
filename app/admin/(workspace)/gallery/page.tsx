import { requireSuperAdmin } from "@/lib/admin";
import { HomeGalleryManager, type GalleryItem } from "@/components/admin/HomeGalleryManager";

export default async function AdminGalleryPage() {
  const { supabase } = await requireSuperAdmin();
  const { data, error } = await supabase.from("homepage_gallery").select("id,image_url,title,description,sort_order,is_published").order("sort_order").order("created_at");
  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">Couldn’t load the gallery. Apply the homepage gallery migration in Supabase.</p>;
  return <HomeGalleryManager items={(data || []) as GalleryItem[]} />;
}
