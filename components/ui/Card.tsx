import type { HTMLAttributes } from "react";

export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-2xl border border-sand/20 bg-ivory p-6 text-espresso shadow-sm ${className}`} {...props} />;
}
