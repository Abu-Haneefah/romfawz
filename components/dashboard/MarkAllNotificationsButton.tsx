"use client";

import { CheckCheck, LoaderCircle } from "lucide-react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markAllPilgrimNotificationsRead } from "@/app/dashboard/actions";
import { useToast } from "@/components/ui/ToastProvider";

export function MarkAllNotificationsButton({ unreadCount }: { unreadCount: number }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  function markAll() {
    startTransition(async () => {
      const result = await markAllPilgrimNotificationsRead();
      if (!result.ok) {
        toast.error({ title: "Couldn’t mark notifications as read", description: "Please try again." });
        return;
      }
      toast.success({ title: "All caught up", description: "All notifications and announcements are marked as read." });
      router.refresh();
    });
  }

  return <button type="button" disabled={!unreadCount || pending} onClick={markAll} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e5d8c7] px-3 text-[10px] font-semibold text-[#705b48] transition hover:bg-[#faf7f1] disabled:cursor-not-allowed disabled:opacity-45">{pending ? <LoaderCircle size={13} className="animate-spin" /> : <CheckCheck size={13} />} Read all</button>;
}
