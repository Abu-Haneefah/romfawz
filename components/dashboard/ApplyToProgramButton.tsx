import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function ApplyToProgramButton({ packageId }: { packageId: string; title?: string; enabled?: boolean }) {
  return <Link href={`/dashboard/packages/${encodeURIComponent(packageId)}`} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 text-xs font-semibold text-espresso transition hover:bg-[#efba42]">View program details &amp; register <ArrowRight size={14} /></Link>;
}
