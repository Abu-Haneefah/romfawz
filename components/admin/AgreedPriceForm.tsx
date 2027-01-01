"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setApplicationPrice } from "@/app/admin/application-price";
import { useToast } from "@/components/ui/ToastProvider";

export function AgreedPriceForm({ id }: { id: string }) {
  const [amount, setAmount] = useState("");
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const toast = useToast();
  const router = useRouter();
  return <div className="space-y-2">
    <label className="block text-xs font-semibold">Agreed price (NGN)<input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#e5d8c7] px-3" /></label>
    {confirm ? <div className="flex flex-wrap gap-2"><button type="button" disabled={pending} onClick={() => startTransition(async () => {
      try {
        const result = await setApplicationPrice(id, amount);
        if (!result.ok) { toast.error({ title: "Price not saved", description: "Enter a valid price and check the application." }); return; }
        toast.success({ title: "Price saved", description: "The pilgrim can now record a payment." });
        router.refresh();
      } catch { toast.error({ title: "Price not saved", description: "Please try again." }); }
      finally { setConfirm(false); }
    })} className="rounded-lg bg-[#0f5c4d] px-3 py-2 text-xs font-semibold text-white">Confirm price</button><button type="button" onClick={() => setConfirm(false)} className="px-3 text-xs">Cancel</button></div> : <button type="button" disabled={!Number(amount) || pending} onClick={() => setConfirm(true)} className="rounded-lg border border-[#e5d8c7] px-3 py-2 text-xs font-semibold disabled:opacity-50">Set agreed price</button>}
  </div>;
}
