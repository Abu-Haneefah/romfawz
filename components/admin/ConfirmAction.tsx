"use client";

import { Check, LoaderCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { createPortal } from "react-dom";
import { RomfawzLoader } from "@/components/ui/RomfawzLoader";

function SubmitAction({
  label,
  tone,
}: {
  label: string;
  tone: "dark" | "quiet" | "danger";
}) {
  const { pending } = useFormStatus();
  return (
    <>
      {pending && <RomfawzLoader message="Saving the admin review…" />}
      <button
        type="submit"
        disabled={pending}
        className={`flex h-10 w-full min-w-32 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold text-white disabled:cursor-wait disabled:opacity-70 sm:w-auto ${
          tone === "danger"
            ? "bg-[#9c2f25] hover:bg-[#7d241c]"
            : "bg-[#2b1810] hover:bg-[#472c1f]"
        }`}
      >
        {pending ? (
          <>
            <LoaderCircle size={15} className="animate-spin" /> Working…
          </>
        ) : (
          <>
            <Check size={15} />
            {label}
          </>
        )}
      </button>
    </>
  );
}

export function ConfirmAction({
  action,
  values,
  label,
  title,
  description,
  tone = "dark",
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  values: Record<string, string>;
  label: string;
  title: string;
  description: string;
  tone?: "dark" | "quiet" | "danger";
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const triggerClass =
    tone === "dark"
      ? "bg-[#2b1810] text-white hover:bg-[#472c1f]"
      : tone === "danger"
        ? "border border-red-200 text-[#9c2f25] hover:bg-red-50"
        : "border border-[#e5d8c7] text-[#705b48] hover:bg-[#faf7f1]";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition ${triggerClass}`}
      >
        {label}
      </button>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-[#1d120d]/60 p-4 sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-action-title"
              className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-[#fffdf9] p-5 text-[#33251c] shadow-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b782e]">
                    Confirm action
                  </p>
                  <h2
                    id="confirm-action-title"
                    className="mt-2 font-heading text-xl font-semibold"
                  >
                    {title}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close dialog"
                  onClick={() => setOpen(false)}
                  className="shrink-0 rounded-lg p-1.5 text-[#897968] hover:bg-[#f2ece3]"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="mt-3 text-sm leading-6 text-[#796958]">
                {description}
              </p>
              <form action={action} className="mt-5 space-y-4">
                {Object.entries(values).map(([name, value]) => (
                  <input key={name} type="hidden" name={name} value={value} />
                ))}
                {children}
                <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="h-10 w-full rounded-xl border border-[#e8ded0] px-4 text-xs font-medium text-[#665342] hover:bg-[#f8f4ec] sm:w-auto"
                  >
                    Cancel
                  </button>
                  <SubmitAction label={label} tone={tone} />
                </div>
              </form>
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
