"use client";

import { LoaderCircle } from "lucide-react";
import { createPortal } from "react-dom";

export function RomfawzLoader({ message = "Saving your journey details…" }: { message?: string }) {
  if (typeof document === "undefined") return null;
  return createPortal(<div className="fixed inset-0 z-[200] grid place-items-center overflow-y-auto bg-[#21140f]/75 p-4 backdrop-blur-sm sm:p-5" role="status" aria-live="assertive" aria-label={message}>
    <div className="flex w-full max-w-xs flex-col items-center rounded-3xl border border-white/10 bg-[#2b1810] px-8 py-9 text-center text-[#faf5ea] shadow-[0_30px_100px_-35px_rgba(0,0,0,.8)]">
      <span className="relative flex size-[76px] items-center justify-center rounded-full border border-[#e3a92f]/35 bg-[#e3a92f]/10 text-[#f3cc6b]">
        <span className="absolute inset-1 rounded-full border-2 border-transparent border-t-[#f3cc6b] border-r-[#f3cc6b]/35 animate-spin" />
        <span className="font-heading text-2xl font-bold">R</span>
        <LoaderCircle size={13} className="absolute -right-1 -top-1 animate-spin text-[#f3cc6b]" />
      </span>
      <p className="mt-5 font-heading text-lg font-semibold">Romfawz</p>
      <p className="mt-2 text-xs leading-5 text-white/65">{message}</p>
    </div>
  </div>, document.body);
}
