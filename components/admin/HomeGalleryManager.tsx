"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { CloudinaryImageUpload } from "@/components/admin/CloudinaryImageUpload";
import { deleteGalleryItem, saveGalleryItem } from "@/app/admin/gallery-actions";
import { useToast } from "@/components/ui/ToastProvider";
import { CustomDropdown } from "@/components/ui/CustomDropdown";

export type GalleryItem = { id: string; image_url: string; title: string; description: string; sort_order: number; is_published: boolean };

export function HomeGalleryManager({ items }: { items: GalleryItem[] }) {
  const [draft, setDraft] = useState<Partial<GalleryItem> | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const field = "mt-1 w-full rounded-xl border border-[#e5d8c7] bg-white px-3 py-2 text-sm";
  function save() {
    if (!draft) return;
    startTransition(async () => {
      try {
        const result = await saveGalleryItem(draft);
        if (!result.ok) { toast.error({ title: "Photo not saved", description: "Check the photo, title and position." }); return; }
        setDraft(null);
        toast.success({ title: "Gallery updated", description: "Your changes are saved for the homepage." });
        router.refresh();
      } catch { toast.error({ title: "Photo not saved", description: "Please try again." }); }
    });
  }
  function remove(id: string) {
    startTransition(async () => {
      try {
        const result = await deleteGalleryItem(id);
        if (!result.ok) { toast.error({ title: "Photo not removed" }); return; }
        setDeleting(null);
        toast.success({ title: "Photo removed" });
        router.refresh();
      } catch { toast.error({ title: "Photo not removed", description: "Please try again." }); }
    });
  }
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9c7835]">Website content</p><h1 className="mt-2 font-heading text-2xl font-semibold">Homepage gallery</h1><p className="mt-2 text-sm text-[#806e5e]">Manage the photos and captions in the homepage carousel.</p></div>
      <button type="button" onClick={() => setDraft({ image_url: "", title: "", description: "", sort_order: Math.max(0, ...items.map((item) => item.sort_order)) + 1, is_published: true })} className="rounded-xl bg-gold px-4 py-3 text-sm font-semibold text-espresso">Add photo</button></div>
    {draft && <section className="space-y-4 rounded-2xl border border-[#e9dfd1] bg-white p-5"><h2 className="font-heading text-lg font-semibold">{draft.id ? "Edit photo" : "Add photo"}</h2>
      <CloudinaryImageUpload purpose="gallery" initialUrl={draft.image_url} onUploaded={(url) => setDraft((current) => current ? { ...current, image_url: url } : current)} />
      <label className="block text-xs font-semibold">Photo title<input className={field} value={draft.title || ""} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
      <label className="block text-xs font-semibold">Caption<textarea className={field} value={draft.description || ""} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
      <label className="block text-xs font-semibold">Display position<input type="number" min="0" className={field} value={draft.sort_order ?? 0} onChange={(event) => setDraft({ ...draft, sort_order: Number(event.target.value) })} /></label>
      <div className="text-xs font-semibold">Visibility<CustomDropdown label="Visibility" value={draft.is_published ? "published" : "draft"} options={[{ label: "Published", value: "published" }, { label: "Hidden", value: "draft" }]} onChange={(value) => setDraft({ ...draft, is_published: value === "published" })} /></div>
      <div className="flex gap-3"><button type="button" disabled={pending || !draft.image_url || !draft.title || draft.title.trim().length < 2} onClick={save} className="rounded-xl bg-[#0f5c4d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Save photo</button><button type="button" onClick={() => setDraft(null)} className="px-4 text-sm">Cancel</button></div>
    </section>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{items.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-[#e9dfd1] bg-white"><div className="relative aspect-[4/3] bg-[#f1e7d6]"><Image src={item.image_url} alt={item.title} fill unoptimized sizes="(max-width: 640px) 100vw, 33vw" className="object-contain" /></div>
      <div className="space-y-2 p-4"><p className="text-[10px] font-semibold uppercase text-[#92712f]">Position {item.sort_order} · {item.is_published ? "Published" : "Hidden"}</p><h2 className="font-heading font-semibold">{item.title}</h2><p className="text-xs leading-5 text-[#806e5e]">{item.description}</p>
        {deleting === item.id ? <div className="flex flex-wrap gap-2"><button type="button" disabled={pending} onClick={() => remove(item.id)} className="rounded-lg bg-red-700 px-3 py-2 text-xs text-white">Confirm removal</button><button type="button" onClick={() => setDeleting(null)} className="px-3 text-xs">Cancel</button></div> : <div className="flex gap-3"><button type="button" onClick={() => setDraft(item)} className="text-xs font-semibold text-[#0f5c4d]">Edit</button><button type="button" onClick={() => setDeleting(item.id)} className="text-xs font-semibold text-red-700">Remove</button></div>}
      </div></article>)}</div>
  </div>;
}
