"use client";

import { createClient } from "@/lib/supabase/browser";
import Image from "next/image";
import { CheckCircle2, FileUp, LoaderCircle, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";

export function PrivatePilgrimUpload({ userId, name, label, path, imageOnly = false, disabled = false, onUploaded, onRemove }: { userId: string; name: string; label: string; path?: string; imageOnly?: boolean; disabled?: boolean; onUploaded: (path: string) => void; onRemove: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{ path: string; url: string } | null>(null);
  useEffect(() => {
    let alive = true;
    if (!path || !imageOnly) return () => { alive = false; };
    void createClient().storage.from("documents").createSignedUrl(path, 3600).then(({ data }) => { if (alive && data?.signedUrl) setPreview({ path, url: data.signedUrl }); });
    return () => { alive = false; };
  }, [path, imageOnly]);
  const previewUrl = path && preview?.path === path ? preview.url : "";
  async function upload(file?: File) {
    setError("");
    if (!file) return;
    if (!(imageOnly ? file.type.startsWith("image/") : ["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type))) { const message = imageOnly ? "Choose a JPG, PNG, or WebP image." : "Choose a JPG, PNG, WebP, or PDF file."; setError(message); toast.error({ title: "Unsupported file", description: message }); return; }
    if (file.size > 5 * 1024 * 1024) { setError("This file is larger than 5 MB."); toast.error({ title: "File is too large", description: "Choose a file no larger than 5 MB." }); return; }
    setBusy(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const objectPath = `${userId}/profile/${name}-${Date.now()}-${safeName}`;
      const { error: uploadError } = await createClient().storage.from("documents").upload(objectPath, file, { upsert: false, contentType: file.type });
      if (uploadError) throw uploadError;
      onUploaded(objectPath);
      toast.success({ title: "Document uploaded", description: `${label} is saved privately to your application.` });
    } catch {
      setError("Upload failed. Check your connection and try again.");
      toast.error({ title: "Upload failed", description: "Check your connection and try again." });
    } finally { setBusy(false); }
  }

  return <div className="rounded-xl border border-[#e9dfd1] bg-[#fffefa] p-3">
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3">{imageOnly && previewUrl && <Image src={previewUrl} alt={`${label} preview`} width={48} height={48} unoptimized className="size-12 shrink-0 rounded-xl border border-[#e8ded0] object-cover" />}<div className="min-w-0"><p className="text-xs font-semibold text-[#544333]">{label}</p>{path ? <p className="mt-1 flex items-center gap-1.5 text-[10px] text-[#28735f]"><CheckCircle2 size={13} /> Uploaded securely</p> : <p className="mt-1 text-[10px] text-[#8c7967]">Private upload · maximum 5 MB · {imageOnly ? "Image file" : "JPG, PNG, WebP, or PDF"}</p>}</div></div><div className="flex items-center gap-2"><label className={`inline-flex h-9 items-center gap-2 rounded-lg border border-[#e3d7c7] px-3 text-[10px] font-semibold text-[#725a3c] transition ${disabled || busy ? "cursor-not-allowed bg-[#f2eee8] opacity-60" : "cursor-pointer hover:bg-[#f8f4eb]"}`}><input type="file" accept={imageOnly ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp,application/pdf"} className="sr-only" disabled={busy || disabled} onChange={(event) => { void upload(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />{busy ? <LoaderCircle size={14} className="animate-spin" /> : <FileUp size={14} />}{busy ? "Uploading" : path ? "Replace file" : "Choose file"}</label>{path && <button type="button" disabled={disabled} onClick={onRemove} aria-label={`Remove ${label}`} className="flex size-9 items-center justify-center rounded-lg text-[#9a5548] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"><Trash2 size={14} /></button>}</div></div>
    {error && <p role="alert" className="mt-2 text-[10px] text-red-700">{error}</p>}
  </div>;
}
