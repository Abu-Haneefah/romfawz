import type { InputHTMLAttributes } from "react";

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`min-h-11 w-full rounded-lg border border-sand/60 bg-ivory px-3.5 py-2 text-espresso placeholder:text-cocoa/55 focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/20 disabled:opacity-50 ${className}`} {...props} />;
}
