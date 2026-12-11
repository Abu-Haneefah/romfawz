"use client";

import { MessageCircle, Send } from "lucide-react";
import { useState, useTransition } from "react";
import { sendProfileReviewMessage } from "@/app/dashboard/actions";
import { RomfawzLoader } from "@/components/ui/RomfawzLoader";
import { useToast } from "@/components/ui/ToastProvider";

export type ProfileMessage = { id: string; user_id: string; author_id: string; author_role: "admin" | "pilgrim"; body: string; created_at: string };

export function ProfileConversation({ userId, currentUserId, initialMessages, title = "Profile review conversation" }: { userId: string; currentUserId: string; initialMessages: ProfileMessage[]; title?: string }) {
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const text = body.trim();
    if (!text) { toast.error({ title: "Comment is empty", description: "Write a message before sending." }); return; }
    startTransition(async () => {
      const result = await sendProfileReviewMessage(userId, text);
      if (!result.ok) { const detail = result.error === "recipient" ? "You can’t send a message to this profile." : "We couldn’t send your comment. Try again."; setError(detail); toast.error({ title: "Comment not sent", description: detail }); return; }
      setMessages((current) => [...current, result.message]);
      setBody("");
      toast.success({ title: "Comment sent", description: "Your message is visible in the profile conversation." });
    });
  }

  return <section className="overflow-hidden rounded-2xl border border-[#e9dfd1] bg-white">
    <div className="flex items-center gap-3 border-b border-[#eee7dd] px-5 py-4"><span className="flex size-9 items-center justify-center rounded-xl bg-[#f4eddf] text-[#947331]"><MessageCircle size={17} /></span><div><h2 className="font-heading text-base font-semibold">{title}</h2><p className="mt-1 text-[10px] text-[#897767]">Messages are visible to the pilgrim and Romfawz admin team.</p></div></div>
    <div aria-live="polite" className="max-h-[420px] min-h-28 space-y-3 overflow-y-auto bg-[#faf8f4] p-4 sm:p-5">
      {messages.length ? messages.map((message) => {
        const mine = message.author_id === currentUserId;
        return <article key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}><div className={`max-w-[88%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${mine ? "rounded-br-md bg-[#0f5c4d] text-white" : "rounded-bl-md border border-[#e9dfd1] bg-white text-[#49382c]"}`}><div className="flex items-center justify-between gap-4"><p className={`text-[9px] font-bold uppercase tracking-wide ${mine ? "text-white/70" : "text-[#98732d]"}`}>{message.author_role === "admin" ? "Romfawz admin" : "Pilgrim"}{mine ? " · You" : ""}</p><time className={`text-[9px] ${mine ? "text-white/55" : "text-[#9a8978]"}`}>{message.created_at.replace("T", " ").slice(0, 16)} UTC</time></div><p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5">{message.body}</p></div></article>;
      }) : <div className="flex min-h-20 items-center justify-center rounded-xl border border-dashed border-[#e4d8c7] bg-white px-4 text-center text-xs leading-5 text-[#897767]">No comments yet. Use this conversation to ask questions or provide feedback about the submitted profile.</div>}
    </div>
    <form onSubmit={send} className="border-t border-[#eee7dd] p-4 sm:p-5"><label htmlFor={`profile-comment-${userId}`} className="block text-[10px] font-semibold text-[#574636]">Add a comment or reply</label><div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end"><textarea id={`profile-comment-${userId}`} value={body} onChange={(event) => setBody(event.currentTarget.value)} maxLength={3000} rows={3} placeholder="Write a question or response…" className="min-h-20 flex-1 resize-y rounded-xl border border-[#e7ded2] bg-white px-3 py-2.5 text-sm text-[#35271d] outline-none focus:border-[#bd8c24] focus:ring-2 focus:ring-[#e3a92f]/15" /><button type="submit" disabled={pending || !body.trim()} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2b1810] px-4 text-xs font-semibold text-white transition hover:bg-[#472c1f] disabled:cursor-not-allowed disabled:opacity-50">{pending ? "Sending…" : "Send"}<Send size={13} /></button></div>{error && <p role="alert" className="mt-2 text-[10px] text-red-700">{error}</p>}</form>
    {pending && <RomfawzLoader message="Sending your profile comment…" />}
  </section>;
}
