"use client";

import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Pencil, X } from "lucide-react";
import { useEffect, useState } from "react";
import { PackageForm, type PackageFormValues } from "@/components/admin/PackageForm";
import { useToast } from "@/components/ui/ToastProvider";

export function PackageEditDialog({ program }: { program: PackageFormValues }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const formKey = `${program.id}:${program.title}:${program.price}:${program.pricingMode}:${JSON.stringify(program.tiers)}:${program.is_active}`;

  return <>
    <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#e5d8c7] px-3 py-2 text-[11px] font-semibold text-[#705b48] transition hover:bg-[#faf7f1]"><Pencil size={13} /> Edit</button>
    {open && typeof document !== "undefined" && createPortal(
      <div className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-[#1d120d]/65 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby={`edit-program-${program.id}`} className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#e9dfd1] bg-white p-4 shadow-2xl sm:max-h-[calc(100dvh-3rem)] sm:p-7 text-[#33251c]">
          <div className="mb-5 flex items-start justify-between gap-4 border-b border-[#e9dfd1] pb-4">
            <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9c7835]">Edit program</p><h2 id={`edit-program-${program.id}`} className="mt-1 font-heading text-xl font-semibold text-[#33251c]">{program.title}</h2></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close edit program" className="rounded-lg p-2 text-[#806e5e] transition hover:bg-[#f3ede4]"><X size={18} /></button>
          </div>
          <div className="bg-[#f8f5ef] rounded-xl p-4 sm:p-5 border border-[#e9dfd1]"><PackageForm key={formKey} initial={program} onSaved={() => { toast.success({ title: "Program updated", description: "The revised details are now saved." }); setOpen(false); router.refresh(); }} /></div>
        </section>
      </div>,
      document.body,
    )}
  </>;
}
