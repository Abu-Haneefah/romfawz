"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createPortal } from "react-dom";
import { LoaderCircle, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { CloudinaryImageUpload } from "@/components/admin/CloudinaryImageUpload";
import { savePackage } from "@/app/admin/actions";
import { generateProgramDescription } from "@/app/admin/program-description";
import {
  discountedPrice,
  programPricingSchema,
  type ProgramTier,
} from "@/lib/program-pricing";
import { NairaInput } from "@/components/ui/NairaInput";
import { useToast } from "@/components/ui/ToastProvider";

const schema = z
  .object({
    id: z.string(),
    type: z.enum(["hajj", "umrah", "hotel", "visa", "other"]),
    title: z.string().trim().min(4, "Enter a program title."),
    description: z
      .string()
      .trim()
      .min(20, "Please add at least 20 characters."),
    price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter a valid NGN amount."),
    pricingMode: z.enum(["fixed", "tiers", "quote"]),
    discountPercent: z
      .string()
      .refine(
        (value) =>
          !value || (/^\d+(\.\d{1,2})?$/.test(value) && Number(value) < 100),
        "Enter a percentage from 0 to less than 100.",
      ),
    tiers: z.array(
      z.object({
        name: z.string(),
        rooms: z.array(
          z.object({
            label: z.string(),
            price: z.string(),
            originalPrice: z.string(),
          }),
        ),
      }),
    ),
    image_urls: z.array(z.string().url()).max(20),
    start_date: z.string(),
    end_date: z.string(),
    duration_days: z.string(),
    capacity: z.string(),
    inclusions: z.string(),
    image_url: z.string(),
    is_active: z.boolean(),
  })
  .refine(
    (value) =>
      !value.start_date ||
      !value.end_date ||
      value.end_date >= value.start_date,
    { path: ["end_date"], message: "End date must follow start date." },
  )
  .refine((value) => value.pricingMode !== "fixed" || Number(value.price) > 0, {
    path: ["price"],
    message: "Enter a price or choose quote pricing.",
  })
  .refine(
    (value) => value.pricingMode !== "quote" || !Number(value.discountPercent),
    {
      path: ["discountPercent"],
      message: "Quote pricing cannot have a percentage discount.",
    },
  )
  .refine(
    (value) =>
      programPricingSchema.safeParse({
        mode: value.pricingMode,
        tiers: value.pricingMode === "tiers" ? value.tiers : [],
      }).success,
    {
      path: ["tiers"],
      message: "Add a name and valid room prices for every package.",
    },
  );
type Values = z.infer<typeof schema>;
export type PackageFormValues = Values;

export function PackageForm({
  initial,
  onSaved,
}: {
  initial?: Partial<Values>;
  onSaved?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<Values | null>(null);
  const toast = useToast();
  const [generating, setGenerating] = useState(false);
  const [uploadVersion, setUploadVersion] = useState(0);
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    control,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      id: initial?.id || "",
      type: initial?.type || "hajj",
      title: initial?.title || "",
      description: initial?.description || "",
      price: initial?.price || "0",
      start_date: initial?.start_date || "",
      end_date: initial?.end_date || "",
      duration_days: initial?.duration_days || "",
      capacity: initial?.capacity || "",
      inclusions: initial?.inclusions || "",
      image_url: initial?.image_url || "",
      is_active: initial?.is_active ?? true,
      pricingMode:
        initial?.pricingMode ||
        (initial?.price && Number(initial.price) > 0 ? "fixed" : "quote"),
      tiers: initial?.tiers || [],
      image_urls: initial?.image_urls || [],
      discountPercent: initial?.discountPercent || "",
    },
  });
  const pricingMode = useWatch({ control, name: "pricingMode" });
  const discount = Number(useWatch({ control, name: "discountPercent" })) || 0;
  const basePrice = Number(useWatch({ control, name: "price" })) || 0;
  const tiers = useWatch({ control, name: "tiers" }) || [];
  const photos = useWatch({ control, name: "image_urls" }) || [];
  const updateTiers = (next: ProgramTier[]) =>
    setValue("tiers", next, { shouldDirty: true });
  async function generate() {
    setGenerating(true);
    try {
      const values = getValues();
      const result = await generateProgramDescription({
        title: values.title,
        type: values.type,
        inclusions: values.inclusions,
      });
      if (!result.ok) {
        toast.error({
          title: "Description not generated",
          description: result.message,
        });
        return;
      }
      setValue("description", result.description, {
        shouldDirty: true,
        shouldValidate: true,
      });
      toast.success({
        title: "Description generated",
        description: "Review and edit it before saving.",
      });
    } catch {
      toast.error({
        title: "Description not generated",
        description: "Please try again.",
      });
    } finally {
      setGenerating(false);
    }
  }
  const submit = handleSubmit((values) => {
    setPendingValues(values);
    setConfirmOpen(true);
  });
  const confirmSubmit = () => {
    if (!pendingValues) return;
    const formData = new FormData();
    Object.entries(pendingValues).forEach(([key, value]) =>
      formData.set(key, String(value)),
    );
    formData.set("tiers", JSON.stringify(pendingValues.tiers));
    formData.set("image_urls", JSON.stringify(pendingValues.image_urls));
    startTransition(async () => {
      const result = await savePackage(formData);
      if (result.ok) {
        const savedValues = pendingValues;
        reset(
          savedValues.id
            ? savedValues
            : {
                id: "",
                type: "hajj",
                title: "",
                description: "",
                price: "0",
                pricingMode: "quote",
                discountPercent: "",
                tiers: [],
                image_urls: [],
                start_date: "",
                end_date: "",
                duration_days: "",
                capacity: "",
                inclusions: "",
                image_url: "",
                is_active: true,
              },
        );
        if (!savedValues.id) setUploadVersion((value) => value + 1);
        setConfirmOpen(false);
        setPendingValues(null);
        toast.success({
          title: savedValues.id ? "Program updated" : "Program saved",
          description: savedValues.id
            ? "Your changes have been saved."
            : "The form is ready for another program.",
        });
        onSaved?.();
      } else {
        setConfirmOpen(false);
        setPendingValues(null);
        toast.error({
          title: "Program not saved",
          description:
            result.error === "invalid"
              ? "Please review the program details and try again."
              : "Please try again.",
        });
      }
    });
  };
  const field =
    "mt-2 h-11 w-full rounded-xl border border-[#e7ded2] bg-white px-3 text-sm outline-none focus:border-[#bd8c24] focus:ring-2 focus:ring-[#e3a92f]/15";
  return (
    <>
      <form
        onSubmit={(event) => void submit(event)}
        noValidate
        className="space-y-5"
      >
        <input type="hidden" {...register("id")} />
        <input type="hidden" {...register("image_url")} />
        <div>
          <p className="text-xs font-semibold text-[#614d3d]">Cover photo</p>
          <div className="mt-2">
            <CloudinaryImageUpload
              key={`${initial?.image_url || "new"}-${uploadVersion}`}
              initialUrl={initial?.image_url}
              onUploaded={(url) =>
                setValue("image_url", url, { shouldDirty: true })
              }
            />
          </div>
          <div className="mt-4 space-y-3">
            <p className="text-xs font-semibold text-[#614d3d]">
              Program gallery · {photos.length}/20
            </p>
            {photos.map((url, index) => (
              <div key={url} className="flex items-center gap-3">
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#80632b] underline"
                >
                  Photo {index + 1}
                </a>
                <button
                  type="button"
                  onClick={() =>
                    setValue(
                      "image_urls",
                      photos.filter((photo) => photo !== url),
                      { shouldDirty: true },
                    )
                  }
                  className="text-xs font-semibold text-red-700"
                >
                  Remove
                </button>
              </div>
            ))}
            {photos.length < 20 && (
              <CloudinaryImageUpload
                key={photos.length}
                onUploaded={(url) =>
                  setValue(
                    "image_urls",
                    [...photos, url].filter(
                      (photo, index, all) => all.indexOf(photo) === index,
                    ),
                    { shouldDirty: true },
                  )
                }
              />
            )}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold">
            Program type
            <select {...register("type")} className={field}>
              <option value="hajj">Hajj</option>
              <option value="umrah">Umrah</option>
              <option value="hotel">Hotel booking</option>
              <option value="visa">Visa service</option>
              <option value="other">Other service</option>
            </select>
          </label>
          <label className="block text-xs font-semibold">
            Program title
            <input
              {...register("title")}
              className={field}
              placeholder="Hajj 2027 · Guided group"
            />
            {errors.title && (
              <span className="text-xs text-red-700">
                {errors.title.message}
              </span>
            )}
          </label>
        </div>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="program-description"
              className="text-xs font-semibold"
            >
              Description
            </label>
            <button
              type="button"
              disabled={generating}
              onClick={() => void generate()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#f4ead4] px-3 py-2 text-xs font-semibold text-[#70501c] disabled:opacity-60"
            >
              {generating ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Sparkles size={15} />
              )}{" "}
              {generating ? "Generating…" : "Generate with AI"}
            </button>
          </div>
          <textarea
            id="program-description"
            {...register("description")}
            rows={4}
            className={`${field} h-auto py-3`}
            placeholder="Describe this travel program."
          />
          {errors.description && (
            <span className="text-xs text-red-700">
              {errors.description.message}
            </span>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold">
            Pricing
            <select {...register("pricingMode")} className={field}>
              <option value="quote">Request a quote</option>
              <option value="fixed">Single price</option>
              <option value="tiers">Packages and room options</option>
            </select>
          </label>
          <label className="block text-xs font-semibold">
            Capacity
            <input
              {...register("capacity")}
              inputMode="numeric"
              className={field}
              placeholder="Optional"
            />
          </label>
        </div>
        {pricingMode === "fixed" && (
          <div className="text-xs font-semibold">
            Price in NGN
            <Controller
              name="price"
              control={control}
              render={({ field: input }) => (
                <NairaInput
                  value={input.value}
                  onChange={input.onChange}
                  className={field}
                />
              )}
            />
            {errors.price && (
              <span className="text-xs text-red-700">
                {errors.price.message}
              </span>
            )}
          </div>
        )}
        {pricingMode !== "quote" && (
          <div className="rounded-xl border border-[#e7ded2] bg-[#faf6ed] p-4">
            <label className="block text-xs font-semibold">
              Bonanza discount (%) · optional
              <input
                {...register("discountPercent")}
                type="number"
                min="0"
                max="99.99"
                step="0.01"
                className={field}
                placeholder="e.g. 10"
              />
            </label>
            {errors.discountPercent && (
              <p className="text-xs text-red-700">
                {errors.discountPercent.message}
              </p>
            )}
            <p className="mt-2 text-xs text-[#806e5e]">
              Applied to the program price and every room option when saved.
            </p>
            {discount > 0 &&
              discount < 100 &&
              pricingMode === "fixed" &&
              basePrice > 0 && (
                <p className="mt-2 text-sm font-semibold text-[#0f5c4d]">
                  Discounted price · ₦
                  {discountedPrice(basePrice, discount).toLocaleString("en-NG")}
                </p>
              )}
          </div>
        )}
        {pricingMode === "tiers" && (
          <section className="space-y-3 rounded-2xl border border-[#e7ded2] bg-[#fffdf9] p-4">
            <p className="text-xs font-semibold">Package options</p>
            <p className="text-xs text-[#806e5e]">
              Add packages such as Basic, Standard or Premium, with a price for
              each room option.
            </p>
            {tiers.map((tier, index) => (
              <div
                key={index}
                className="space-y-3 rounded-xl border border-[#e7ded2] p-3"
              >
                <div className="flex items-end gap-2">
                  <label className="flex-1 text-xs font-semibold">
                    Package name
                    <input
                      className={field}
                      value={tier.name}
                      onChange={(event) =>
                        updateTiers(
                          tiers.map((item, i) =>
                            i === index
                              ? { ...item, name: event.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Basic"
                    />
                  </label>
                  <button
                    type="button"
                    aria-label="Remove package"
                    onClick={() =>
                      updateTiers(tiers.filter((_, i) => i !== index))
                    }
                    className="p-3 text-red-700"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                {tier.rooms.map((room, roomIndex) => (
                  <div
                    key={roomIndex}
                    className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]"
                  >
                    {(["label", "price", "originalPrice"] as const).map(
                      (key) => {
                        const change = (value: string) =>
                          updateTiers(
                            tiers.map((item, i) =>
                              i === index
                                ? {
                                    ...item,
                                    rooms: item.rooms.map((r, j) =>
                                      j === roomIndex
                                        ? { ...r, [key]: value }
                                        : r,
                                    ),
                                  }
                                : item,
                            ),
                          );
                        return (
                          <div key={key} className="text-[11px] font-semibold">
                            {key === "label"
                              ? "Room option"
                              : key === "price"
                                ? "Price (NGN)"
                                : "Original price (optional)"}
                            {key === "label" ? (
                              <input
                                className={field}
                                value={room[key]}
                                placeholder="4 in a room"
                                onChange={(event) => change(event.target.value)}
                              />
                            ) : (
                              <NairaInput
                                className={field}
                                value={room[key]}
                                onChange={change}
                              />
                            )}
                          </div>
                        );
                      },
                    )}
                    <button
                      type="button"
                      aria-label="Remove room option"
                      disabled={tier.rooms.length <= 1}
                      onClick={() =>
                        updateTiers(
                          tiers.map((item, i) =>
                            i === index
                              ? {
                                  ...item,
                                  rooms: item.rooms.filter(
                                    (_, j) => j !== roomIndex,
                                  ),
                                }
                              : item,
                          ),
                        )
                      }
                      className="p-3 text-red-700 disabled:opacity-30"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateTiers(
                      tiers.map((item, i) =>
                        i === index
                          ? {
                              ...item,
                              rooms: [
                                ...item.rooms,
                                { label: "", price: "", originalPrice: "" },
                              ],
                            }
                          : item,
                      ),
                    )
                  }
                  className="text-xs font-semibold text-[#80632b]"
                >
                  + Add room option
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateTiers([
                  ...tiers,
                  {
                    name: "",
                    rooms: [{ label: "", price: "", originalPrice: "" }],
                  },
                ])
              }
              className="inline-flex items-center gap-2 rounded-xl border border-[#d9c7a6] px-3 py-2 text-xs font-semibold text-[#70501c]"
            >
              <Plus size={15} /> Add package
            </button>
            {errors.tiers && (
              <p className="text-xs text-red-700">{errors.tiers.message}</p>
            )}
          </section>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-xs font-semibold">
            Start date
            <input {...register("start_date")} type="date" className={field} />
          </label>
          <label className="block text-xs font-semibold">
            End date
            <input {...register("end_date")} type="date" className={field} />
            {errors.end_date && (
              <span className="text-xs text-red-700">
                {errors.end_date.message}
              </span>
            )}
          </label>
          <label className="block text-xs font-semibold">
            Duration · days
            <input
              {...register("duration_days")}
              inputMode="numeric"
              className={field}
              placeholder="Optional"
            />
          </label>
        </div>
        <label className="block text-xs font-semibold">
          Inclusions · one per line
          <textarea
            {...register("inclusions")}
            rows={3}
            className={`${field} h-auto py-3`}
            placeholder={"Visa assistance\nAccommodation\nGuidance"}
          />
        </label>
        <label className="flex items-center gap-3 rounded-xl bg-[#f8f5ef] p-3 text-xs font-medium">
          <input
            type="checkbox"
            {...register("is_active")}
            className="size-4 accent-[#b9861f]"
          />{" "}
          Publish on the public website
        </label>
        <button
          type="submit"
          disabled={pending}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold text-sm font-semibold text-espresso hover:bg-[#efba42] disabled:opacity-70"
        >
          {pending ? (
            <>
              <LoaderCircle size={16} className="animate-spin" /> Saving
            </>
          ) : (
            <>
              <Save size={16} /> Save program
            </>
          )}
        </button>
      </form>
      {confirmOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[110] grid place-items-center overflow-y-auto bg-[#1d120d]/60 p-4 sm:p-6">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="program-confirm-title"
              className="my-auto w-full max-w-md rounded-2xl bg-[#fffdf9] p-5 text-[#33251c] shadow-2xl sm:p-6"
            >
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b782e]">
                Confirm program
              </p>
              <h2
                id="program-confirm-title"
                className="mt-2 font-heading text-xl font-semibold text-espresso"
              >
                {pendingValues?.id
                  ? "Save program changes?"
                  : "Create this program?"}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#796958]">
                {pendingValues?.title} will be{" "}
                {pendingValues?.is_active ? "published on" : "saved for"} the
                website.
              </p>
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setConfirmOpen(false);
                    setPendingValues(null);
                  }}
                  className="h-10 w-full rounded-xl border border-[#e8ded0] px-4 text-xs font-medium text-[#665342] sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={confirmSubmit}
                  className="flex h-10 w-full min-w-32 items-center justify-center gap-2 rounded-xl bg-[#2b1810] px-4 text-xs font-semibold text-white disabled:opacity-70 sm:w-auto"
                >
                  {pending ? (
                    <>
                      <LoaderCircle size={15} className="animate-spin" />{" "}
                      Saving…
                    </>
                  ) : (
                    "Confirm & save"
                  )}
                </button>
              </div>
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
