"use client";

import { CheckCircle2, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Input } from "@/components/ui/Input";

export function LeadForm() {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    setError("");
    setSubmitted(true);
    form.reset();
  }

  return (
    <div>
      {submitted ? (
        <div
          role="status"
          className="rounded-2xl border border-emerald/20 bg-emerald/5 p-7 text-center"
        >
          <CheckCircle2 size={38} className="mx-auto text-emerald" />
          <h3 className="mt-4 font-heading text-2xl font-semibold">
            Thank you for reaching out.
          </h3>
          <p className="mt-2 text-sm leading-6 text-cocoa/70">
            Your interest has been noted. Our team will be in touch once the
            enquiry form is connected.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-5 text-sm font-semibold text-emerald underline underline-offset-4"
          >
            Send another enquiry
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="space-y-2 text-sm font-medium text-cocoa">
              Full name
              <Input
                name="name"
                autoComplete="name"
                placeholder="Your name"
                required
                minLength={2}
              />
            </label>
            <label className="space-y-2 text-sm font-medium text-cocoa">
              Email address
              <Input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
              />
            </label>
            <label className="space-y-2 text-sm font-medium text-cocoa">
              Phone number
              <Input
                type="tel"
                name="phone"
                autoComplete="tel"
                placeholder="Include your country code"
                required
                minLength={7}
              />
            </label>
            <label className="space-y-2 text-sm font-medium text-cocoa">
              I am interested in
              <select
                name="service"
                required
                defaultValue=""
                className="min-h-11 w-full rounded-lg border border-sand/60 bg-ivory px-3.5 py-2 text-espresso focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/20"
              >
                <option value="" disabled>
                  Select a service
                </option>
                <option>Hajj</option>
                <option>Umrah</option>
                <option>Hotel booking </option>
                <option>Visa processing</option>
              </select>
            </label>
            <label className="space-y-2 text-sm font-medium text-cocoa sm:col-span-2">
              Preferred travel period
              <Input
                name="preferred_period"
                placeholder="For example, month or season"
              />
            </label>
            <label className="space-y-2 text-sm font-medium text-cocoa sm:col-span-2">
              Anything else we should know?
              <textarea
                name="message"
                rows={4}
                placeholder="Tell us a little about your plans"
                className="w-full rounded-lg border border-sand/60 bg-ivory px-3.5 py-3 text-espresso placeholder:text-cocoa/55 focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/20"
              />
            </label>
          </div>
          <button
            type="submit"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-gold px-6 py-3 text-sm font-semibold text-espresso transition hover:bg-champagne sm:w-auto"
          >
            Send enquiry <Send size={15} className="ml-2" />
          </button>
          <p className="text-xs leading-5 text-cocoa/50">
            This form is a preview and does not send or store your details yet.
          </p>
        </form>
      )}
    </div>
  );
}
