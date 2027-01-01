"use client";

import { useLayoutEffect, useRef } from "react";
import { formatAmountInput } from "@/lib/program-pricing";

export function NairaInput({ value, onChange, className = "", placeholder = "0" }: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const caretFromEnd = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (caretFromEnd.current === null || !input.current) return;
    const position = Math.max(0, input.current.value.length - caretFromEnd.current);
    input.current.setSelectionRange(position, position);
    caretFromEnd.current = null;
  });
  return <span className={`relative block ${className}`}>
    <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#80632b]">₦</span>
    <input ref={input} type="text" inputMode="decimal" value={formatAmountInput(value)} placeholder={placeholder}
      onChange={(event) => {
        const raw = event.target.value;
        const right = raw.slice(event.target.selectionStart ?? raw.length).replace(/,/g, "").length;
        const formatted = formatAmountInput(raw);
        let position = formatted.length;
        let remaining = right;
        while (position > 0 && remaining > 0) {
          position--;
          if (formatted[position] !== ",") remaining--;
        }
        caretFromEnd.current = formatted.length - position;
        onChange(formatted.replace(/,/g, ""));
      }}
      className="h-full w-full rounded-[inherit] border-0 bg-transparent pl-8 pr-3 text-sm outline-none" />
  </span>;
}
