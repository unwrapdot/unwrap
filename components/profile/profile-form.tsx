"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Trash2 } from "lucide-react";

import { createClient } from "@/lib/supabase/client";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

type Message = { kind: "ok" | "error"; text: string } | null;

export default function ProfileForm({
  userId,
  email,
  initialFirstName,
  initialLastName,
  initialAvatarUrl,
}: {
  userId: string;
  email: string;
  initialFirstName: string;
  initialLastName: string;
  initialAvatarUrl: string | null;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [nameMsg, setNameMsg] = useState<Message>(null);
  const [photoMsg, setPhotoMsg] = useState<Message>(null);

  const initial = (firstName || email).charAt(0).toUpperCase() || "U";

  /** Delete every old avatar file in this user's folder, except `keep`. */
  async function cleanup(keep?: string) {
    const supabase = createClient();
    const { data: files } = await supabase.storage.from("avatars").list(userId);
    const old = (files ?? [])
      .map((f) => `${userId}/${f.name}`)
      .filter((p) => p !== keep);
    if (old.length) await supabase.storage.from("avatars").remove(old);
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again later
    if (!file) return;

    setPhotoMsg(null);
    if (!ALLOWED.includes(file.type)) {
      return setPhotoMsg({ kind: "error", text: "Use a JPG, PNG or WebP image." });
    }
    if (file.size > MAX_BYTES) {
      return setPhotoMsg({ kind: "error", text: "Image must be under 2 MB." });
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${userId}/avatar-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { contentType: file.type, upsert: true });
      if (upErr) throw upErr;

      const { data } = supabase.storage.from("avatars").getPublicUrl(path);

      const { error: metaErr } = await supabase.auth.updateUser({
        data: { avatar_url: data.publicUrl },
      });
      if (metaErr) throw metaErr;

      setAvatarUrl(data.publicUrl);
      setPhotoMsg({ kind: "ok", text: "Profile photo updated." });
      await cleanup(path).catch(() => {}); // best effort
      router.refresh();
    } catch {
      setPhotoMsg({ kind: "error", text: "Couldn't upload the photo. Try again." });
    } finally {
      setUploading(false);
    }
  }

  async function removePhoto() {
    setPhotoMsg(null);
    setUploading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ data: { avatar_url: null } });
      if (error) throw error;
      await cleanup().catch(() => {});
      setAvatarUrl(null);
      setPhotoMsg({ kind: "ok", text: "Photo removed." });
      router.refresh();
    } catch {
      setPhotoMsg({ kind: "error", text: "Couldn't remove the photo. Try again." });
    } finally {
      setUploading(false);
    }
  }

  async function saveNames(e: React.FormEvent) {
    e.preventDefault();
    setNameMsg(null);
    setSaving(true);

    const first = firstName.trim();
    const last = lastName.trim();

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({
      data: {
        first_name: first,
        last_name: last,
        display_name: [first, last].filter(Boolean).join(" "),
      },
    });

    setSaving(false);
    if (error) {
      return setNameMsg({ kind: "error", text: "Couldn't save. Try again." });
    }
    setNameMsg({ kind: "ok", text: "Saved." });
    router.refresh();
  }

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-[#E8E4DE] bg-[#FCFBF9] px-3.5 py-2.5 text-[14px] outline-none transition placeholder:text-[#C2BCB4] focus:border-[#D99DA0] focus:bg-white";

  return (
    <section className="rounded-[20px] border border-[#EFEEEA] bg-white p-6 md:p-7">
      <h2 className="mb-5 text-[16px] font-semibold">Personal details</h2>

      {/* PHOTO */}
      <div className="mb-7 flex items-center gap-5">
        <div className="relative">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt="Your profile photo"
              className="h-[88px] w-[88px] rounded-full border border-[#EFEEEA] object-cover"
            />
          ) : (
            <div className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#F3E8E5] text-[32px] font-semibold text-[#9C7471]">
              {initial}
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">
              <Loader2 size={22} className="animate-spin text-[#9C7471]" />
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-full bg-[#292724] px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-black disabled:opacity-50"
            >
              <Camera size={13} /> {avatarUrl ? "Change photo" : "Upload photo"}
            </button>

            {avatarUrl && (
              <button
                type="button"
                onClick={removePhoto}
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-full border border-[#EAE5DF] px-4 py-2 text-[12px] font-semibold text-[#8A847D] transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
              >
                <Trash2 size={13} /> Remove
              </button>
            )}
          </div>

          <p className="mt-2 text-[11px] text-[#A7A199]">JPG, PNG or WebP. Max 2 MB.</p>

          {photoMsg && (
            <p
              role="status"
              className={`mt-1 text-[12px] ${
                photoMsg.kind === "ok" ? "text-[#5E8068]" : "text-red-500"
              }`}
            >
              {photoMsg.text}
            </p>
          )}

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onPickFile}
            className="hidden"
          />
        </div>
      </div>

      {/* NAMES */}
      <form onSubmit={saveNames} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-[12px] font-semibold text-[#514C46]">
            First name
            <input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              maxLength={40}
              autoComplete="given-name"
              placeholder="Joshua"
              className={inputClass}
            />
          </label>

          <label className="block text-[12px] font-semibold text-[#514C46]">
            Last name
            <input
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              maxLength={40}
              autoComplete="family-name"
              placeholder="Pajarillo"
              className={inputClass}
            />
          </label>
        </div>

        <label className="block text-[12px] font-semibold text-[#514C46]">
          Email
          <input
            value={email}
            disabled
            readOnly
            className={`${inputClass} cursor-not-allowed text-[#9B958E]`}
          />
        </label>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[#B87F83] px-5 py-2.5 text-[12px] font-semibold text-white transition hover:bg-[#A96E73] disabled:opacity-50"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            {saving ? "Saving..." : "Save changes"}
          </button>

          {nameMsg && (
            <p
              role="status"
              className={`text-[12px] ${
                nameMsg.kind === "ok" ? "text-[#5E8068]" : "text-red-500"
              }`}
            >
              {nameMsg.text}
            </p>
          )}
        </div>
      </form>
    </section>
  );
}