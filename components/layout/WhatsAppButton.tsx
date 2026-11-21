"use client";

import { MessageCircle } from "lucide-react";

export function WhatsAppButton() {
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "");
  const message = encodeURIComponent(
    "Hello, I would like to enquire about Hajj and Umrah services.",
  );
  const href = phone
    ? `https://wa.me/${phone}?text=${message}`
    : `https://wa.me/?text=${message}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with Romfawz on WhatsApp"
      className="fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-[#168b63] text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)] transition hover:scale-105 hover:bg-[#10714f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:bottom-7 sm:right-7"
    >
      <MessageCircle size={24} strokeWidth={2} aria-hidden="true" />
    </a>
  );
}
