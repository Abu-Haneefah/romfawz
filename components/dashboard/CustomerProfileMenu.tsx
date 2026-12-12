"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  ChevronDown,
  LoaderCircle,
  LogOut,
  UserRound,
  X,
} from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { RomfawzLoader } from "@/components/ui/RomfawzLoader";
import { useToast } from "@/components/ui/ToastProvider";
import { useMenuDismiss } from "@/lib/useMenuDismiss";

export function CustomerProfileMenu({
  name,
  avatar,
}: {
  name: string;
  avatar: string | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setOpen(false), []);
  useMenuDismiss(open, menuRef, closeMenu);
  async function logout() {
    setLoading(true);
    const { error } = await createClient().auth.signOut();
    if (error) {
      setLoading(false);
      toast.error({
        title: "Couldn’t sign out",
        description: "Please try again.",
      });
      return;
    }
    toast.success({
      title: "Signed out",
      description: "You have safely signed out of your Romfawz account.",
    });
    router.replace("/login");
    router.refresh();
  }
  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Open profile menu"
        className="flex items-center gap-2 rounded-xl border border-[#e7ded2] bg-white p-1.5 pr-2.5 transition hover:bg-[#faf7f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bd8c24]"
      >
        <span className="relative flex size-9 items-center justify-center overflow-hidden rounded-full bg-[#69462a] text-xs font-semibold text-[#f6d783]">
          {avatar ? (
            <Image
              src={avatar}
              alt=""
              fill
              sizes="36px"
              unoptimized
              className="object-cover"
            />
          ) : (
            name.slice(0, 1).toUpperCase()
          )}
        </span>
        <span className="hidden max-w-28 truncate text-xs font-semibold text-[#47382c] sm:block">
          {name}
        </span>
        <ChevronDown size={14} className="text-[#917c68]" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-56 max-w-[calc(100vw-1rem)] rounded-xl border border-[#e9e0d4] bg-white p-1.5 text-[#3b2c22] shadow-xl"
        >
          <Link
            href="/dashboard/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition hover:bg-[#f7f2e9]"
          >
            <UserRound size={16} className="text-[#92712f]" /> Profile
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setConfirm(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-[#8d382e] transition hover:bg-red-50"
          >
            <LogOut size={16} /> Log out
          </button>
        </div>
      )}
      {confirm &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#1d120d]/65 p-4 sm:p-6">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="customer-logout-title"
              className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl bg-[#fffdf9] p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-start justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-[#f6ecda] text-[#8b6420]">
                  <LogOut size={19} />
                </span>
                <button
                  type="button"
                  aria-label="Close confirmation"
                  onClick={() => setConfirm(false)}
                  className="rounded-lg p-1.5 text-[#897968] hover:bg-[#f2ece3]"
                >
                  <X size={18} />
                </button>
              </div>
              <h2
                id="customer-logout-title"
                className="mt-5 font-heading text-xl text-espresso font-semibold"
              >
                Log out of Romfawz?
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#796958]">
                Your saved profile and program details will be here when you
                return.
              </p>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setConfirm(false)}
                  className="h-11 w-full rounded-xl border border-[#e8ded0] text-sm font-medium text-[#665342] hover:bg-[#f8f4ec] sm:w-auto sm:px-4"
                >
                  Stay signed in
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void logout()}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2b1810] px-4 text-sm font-semibold text-white hover:bg-[#452a1d] disabled:opacity-70 sm:w-auto"
                >
                  {loading ? (
                    <>
                      <LoaderCircle size={15} className="animate-spin" />{" "}
                      Logging out
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} /> Log out
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>,
          document.body,
        )}
      {loading && <RomfawzLoader message="Signing you out securely…" />}
    </div>
  );
}
