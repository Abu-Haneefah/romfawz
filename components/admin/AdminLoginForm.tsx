"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { signInAdmin } from "@/app/admin/login/actions";

const schema = z.object({ email: z.email("Enter a valid work email."), password: z.string().min(8, "Password must be at least 8 characters.") });
type FormValues = z.infer<typeof schema>;

export function AdminLoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });
  const submit = handleSubmit((values) => {
    const data = new FormData();
    data.set("email", values.email);
    data.set("password", values.password);
    startTransition(() => { void signInAdmin(data); });
  });
  return <form onSubmit={(event) => void submit(event)} className="mt-8 space-y-5" noValidate>
    <label className="block text-sm font-medium">Work email
      <span className={`mt-2 flex h-12 items-center gap-3 rounded-xl border bg-white px-3.5 focus-within:border-[#bd8c24] focus-within:ring-2 focus-within:ring-[#e3a92f]/15 ${errors.email ? "border-red-400" : "border-[#e9e0d4]"}`}><span aria-hidden="true" className="text-[#9a816c]">✉</span><input {...register("email")} type="email" autoComplete="username" className="h-full w-full bg-transparent text-sm outline-none placeholder:text-[#aa9a89]" placeholder="name@romfawz.com" aria-invalid={Boolean(errors.email)} /></span>
      {errors.email && <span className="mt-1 block text-xs text-red-700">{errors.email.message}</span>}
    </label>
    <label className="block text-sm font-medium">Password
      <span className={`mt-2 flex h-12 items-center gap-3 rounded-xl border bg-white px-3.5 focus-within:border-[#bd8c24] focus-within:ring-2 focus-within:ring-[#e3a92f]/15 ${errors.password ? "border-red-400" : "border-[#e9e0d4]"}`}><span aria-hidden="true" className="text-[#9a816c]">⌑</span><input {...register("password")} type={showPassword ? "text" : "password"} autoComplete="current-password" className="h-full w-full bg-transparent text-sm outline-none placeholder:text-[#aa9a89]" placeholder="Enter your password" aria-invalid={Boolean(errors.password)} /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="grid size-9 shrink-0 place-items-center rounded-lg text-[#806d5d] transition hover:bg-[#f7f2e9] focus-visible:outline-2 focus-visible:outline-[#bd8c24]">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>
      {errors.password && <span className="mt-1 block text-xs text-red-700">{errors.password.message}</span>}
    </label>
    <div className="flex items-center justify-between gap-3 text-xs text-[#806d5d]"><span>Authorized staff only</span><span className="text-right">Need access? Contact the system owner.</span></div>
    <button type="submit" disabled={pending} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 text-sm font-semibold text-espresso shadow-[0_9px_20px_-12px_rgba(146,99,13,.75)] transition hover:-translate-y-0.5 hover:bg-[#efba42] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso disabled:cursor-wait disabled:opacity-70">{pending ? <><LoaderCircle size={17} className="animate-spin" /> Signing in</> : "Sign in to dashboard"}</button>
  </form>;
}
