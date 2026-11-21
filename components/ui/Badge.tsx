import type { HTMLAttributes } from "react";

export function Badge({ className = "", ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={`inline-flex items-center rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold tracking-wide text-cocoa ${className}`} {...props} />;
}
