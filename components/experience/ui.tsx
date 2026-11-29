
"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import type { Theme } from "@/lib/experience";
import { deletePhoto, uploadPhoto } from "@/lib/photos";

/* ---------- Editor pieces (the form side) ---------- */

export const inputClass =
  "box-border w-full min-w-0 max-w-full rounded-xl border border-[#EAE5DF] bg-white px-4 py-3 text-sm text-[#292724] outline-none transition focus:border-[#C58D8D] placeholder:text-[#B4AEA7]";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0 w-full space-y-2">
      <span className="text-sm font-medium text-[#514C46]">
        {label}
      </span>

      {children}

      {hint && (
        <span className="block text-xs text-[#A29A91]">
          {hint}
        </span>
      )}
    </label>
  );
}

export function PhotoField({
  photos,
  onChange,
  max = 1,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  max?: number;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;

    // Only take as many as there is room for (a single-photo field replaces its photo).
    const room = max === 1 ? 1 : Math.max(0, max - photos.length);
    const chosen = files.slice(0, room);

    setError(null);
    setUploading(chosen.length);

    const results = await Promise.allSettled(chosen.map(uploadPhoto));
    const added = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    const failed = results.find((r) => r.status === "rejected");

    setUploading(0);
    if (failed && failed.status === "rejected") {
      setError(failed.reason instanceof Error ? failed.reason.message : "Upload failed.");
    }
    if (!added.length) return;

    if (max === 1) {
      photos.forEach((url) => void deletePhoto(url));
      onChange(added.slice(0, 1));
    } else {
      onChange([...photos, ...added].slice(0, max));
    }
  };

  const remove = (index: number) => {
    void deletePhoto(photos[index]);
    onChange(photos.filter((_, i) => i !== index));
  };

  return (
    <div className="w-full min-w-0 space-y-3">
      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((src, i) => (
            <div
              key={src}
              className="relative aspect-square min-w-0 overflow-hidden rounded-lg"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt=""
                className="h-full w-full object-cover"
              />

              <button
                type="button"
                onClick={() => remove(i)}
                aria-label="Remove photo"
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {(photos.length < max || max === 1) && (
        <button
          type="button"
          disabled={uploading > 0}
          onClick={() => ref.current?.click()}
          className="flex w-full min-w-0 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#E3D5D0] bg-[#FAF6F2] px-3 py-4 text-sm font-medium text-[#925F61] transition hover:border-[#C58D8D] disabled:opacity-60"
        >
          {uploading > 0 ? (
            <Loader2 size={18} className="shrink-0 animate-spin" />
          ) : (
            <ImagePlus size={18} className="shrink-0" />
          )}

          <span className="truncate">
            {uploading > 0
              ? "Uploading…"
              : max === 1 && photos.length
                ? "Replace photo"
                : "Add photo"}
          </span>
        </button>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-500">
          {error}
        </p>
      )}

      <input
        ref={ref}
        type="file"
        accept="image/*"
        multiple={max > 1}
        onChange={onFiles}
        className="hidden"
      />
    </div>
  );
}

/* ---------- View pieces (the themed side) ---------- */

export function PageFrame({
  theme,
  children,
  align = "center",
}: {
  theme: Theme;
  children: React.ReactNode;
  align?: "center" | "left";
}) {
  return (
    <div
      className={`relative box-border flex min-h-[420px] w-full min-w-0 max-w-sm flex-col justify-center overflow-hidden rounded-2xl p-5 shadow-xl sm:min-h-[500px] sm:p-7 ${
        align === "center" ? "text-center" : "text-left"
      }`}
      style={{
        backgroundColor: theme.colors.card,
        color: theme.colors.ink,
        backgroundImage: theme.pattern?.image,
        backgroundSize: theme.pattern?.size,
      }}
    >
      {children}
    </div>
  );
}

export const displayClass = (theme: Theme) =>
  theme.displayFont === "serif"
    ? "font-serif"
    : "font-sans font-semibold";

export function FramedPhoto({
  src,
  theme,
  rotate = 0,
}: {
  src: string;
  theme: Theme;
  rotate?: number;
}) {
  if (theme.frame === "polaroid") {
    return (
      <div
        className="mx-auto box-border w-[80%] max-w-full bg-white p-2 pb-7 shadow-md"
        style={{ transform: `rotate(${rotate}deg)` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className="aspect-[4/3] w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-[80%] max-w-full overflow-hidden rounded-2xl shadow-md">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        className="aspect-[4/3] w-full object-cover"
      />
    </div>
  );
}
