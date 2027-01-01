"use client";

import Image from "next/image";
import { ImagePlus, LoaderCircle, Upload } from "lucide-react";
import { useRef, useState } from "react";

export function CloudinaryImageUpload({ initialUrl = "", onUploaded, purpose = "program" }: { initialUrl?: string; onUploaded?: (url: string) => void; purpose?: "program" | "profile" | "gallery" }) {
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(initialUrl);
  const [preview, setPreview] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  async function upload(file?: File) {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Choose an image file."); return; }
    if (file.size > 10 * 1024 * 1024) { setError("Choose an image under 10 MB."); return; }
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      const signing = await fetch(`/api/admin/cloudinary-sign${purpose === "gallery" ? "?folder=gallery" : ""}`, { method: "POST" });
      const signed = await signing.json();
      if (!signing.ok) throw new Error(signed.error || "Unable to prepare image upload.");
      const form = new FormData();
      form.append("file", file);
      form.append("api_key", signed.apiKey);
      form.append("timestamp", String(signed.timestamp));
      form.append("folder", signed.folder);
      form.append("public_id", signed.publicId);
      form.append("type", signed.type);
      form.append("signature", signed.signature);
      const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`);
        request.upload.onprogress = (event) => { if (event.lengthComputable) setProgress(Math.round(event.loaded / event.total * 100)); };
        request.onload = () => {
          const response = JSON.parse(request.responseText);
          if (request.status >= 200 && request.status < 300) resolve(response);
          else reject(new Error(response.error?.message || "Cloudinary upload failed."));
        };
        request.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
        request.send(form);
      });
      setUrl(result.secure_url);
      setPreview(result.secure_url);
      onUploaded?.(result.secure_url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Image upload failed.");
      setPreview(url);
    } finally { setBusy(false); }
  }

  return <div>
    <input type="hidden" name="image_url" value={url} />
    <input ref={input} type="file" accept="image/*" className="sr-only" onChange={(event) => void upload(event.target.files?.[0])} />
    <button type="button" disabled={busy} onClick={() => input.current?.click()} className="group relative flex w-full items-center gap-4 overflow-hidden rounded-xl border border-dashed border-[#dacdbd] bg-[#faf8f3] p-3 text-left transition hover:border-[#bc8c2b] disabled:opacity-70">
      {preview ? <span className="relative block size-20 shrink-0 overflow-hidden rounded-lg bg-[#eee4d6]"><Image src={preview} alt={`${purpose === "profile" ? "Profile photo" : "Program image"} preview`} fill sizes="80px" unoptimized className="object-cover" /></span> : <span className="flex size-20 shrink-0 items-center justify-center rounded-lg bg-[#f1e7d6] text-[#967236]"><ImagePlus size={24} /></span>}
      <span className="min-w-0 flex-1"><strong className="block text-sm font-semibold">{busy ? "Uploading image…" : preview ? `Change ${purpose === "profile" ? "profile photo" : "program image"}` : `Add ${purpose === "profile" ? "a profile photo" : "a program image"}`}</strong><span className="mt-1 block text-xs text-[#887665]">Cloudinary · JPG, PNG, WebP · up to 10 MB</span>{busy && <span className="mt-2 flex items-center gap-2 text-xs text-[#775319]"><LoaderCircle size={14} className="animate-spin" /> {progress}%</span>}</span>
      {!busy && <Upload size={17} className="mr-2 text-[#92712f]" />}
    </button>
    {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
  </div>;
}
