"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type DropdownOption = { label: string; value: string };

export function CustomDropdown({ label, value, options, placeholder = "Choose one", onChange, disabled = false }: {
  label: string;
  value: string;
  options: DropdownOption[];
  placeholder?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function showOptions(index = Math.max(0, options.findIndex((option) => option.value === value))) {
    setActiveIndex(index);
    setOpen(true);
    requestAnimationFrame(() => optionRefs.current[index]?.focus());
  }

  function moveFocus(index: number) {
    const next = (index + options.length) % options.length;
    setActiveIndex(next);
    optionRefs.current[next]?.focus();
  }

  return <div ref={rootRef} className="relative mt-2">
    <button type="button" disabled={disabled} aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => open ? setOpen(false) : showOptions()} onKeyDown={(event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); showOptions(event.key === "ArrowDown" ? 0 : options.length - 1); }
    }} className={`flex h-11 w-full items-center justify-between gap-3 rounded-xl border bg-white px-3 text-left text-sm outline-none transition focus:border-[#bd8c24] focus:ring-2 focus:ring-[#e3a92f]/15 disabled:cursor-not-allowed disabled:bg-[#f2eee8] disabled:text-[#938777] ${open ? "border-[#bd8c24] ring-2 ring-[#e3a92f]/15" : "border-[#e7ded2]"}`}>
      <span className={selected ? "text-[#35271d]" : "text-[#9a8978]"}>{selected?.label || placeholder}</span>
      <ChevronDown size={16} className={`shrink-0 text-[#907a5d] transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
    {open && <div role="listbox" aria-label={label} className="absolute inset-x-0 top-[calc(100%+6px)] z-40 max-h-60 overflow-y-auto rounded-xl border border-[#e7ded2] bg-white p-1.5 shadow-[0_16px_40px_-18px_rgba(43,24,16,.35)]" onKeyDown={(event) => {
      if (event.key === "ArrowDown") { event.preventDefault(); moveFocus(activeIndex + 1); }
      if (event.key === "ArrowUp") { event.preventDefault(); moveFocus(activeIndex - 1); }
      if (event.key === "Escape") { event.preventDefault(); setOpen(false); rootRef.current?.querySelector("button")?.focus(); }
      if (event.key === "Tab") setOpen(false);
    }}>
      {options.map((option, index) => <button key={option.value} ref={(node) => { optionRefs.current[index] = node; }} type="button" role="option" aria-selected={option.value === value} tabIndex={activeIndex === index ? 0 : -1} onFocus={() => setActiveIndex(index)} onClick={() => { onChange(option.value); setOpen(false); rootRef.current?.querySelector("button")?.focus(); }} className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${option.value === value ? "bg-[#f5edda] font-semibold text-[#5a421c]" : "text-[#574636] hover:bg-[#faf7f1]"}`}>
        {option.label}{option.value === value && <Check size={15} className="text-[#987127]" />}
      </button>)}
    </div>}
  </div>;
}
