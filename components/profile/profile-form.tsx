"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ProfileForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({
      data: { display_name: name.trim() },
    });
    setStatus(error ? "error" : "saved");
    if (!error) router.refresh();
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/login");
  }

  return (
    <>
      <form onSubmit={save} className="mt-8 space-y-4">
        <label className="block text-sm font-medium">
          Display name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={50}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
          />
        </label>
        <button
          disabled={status === "saving"}
          className="rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {status === "saving" ? "Saving..." : "Save changes"}
        </button>
        {status === "saved" && <p className="text-sm text-green-700">Saved.</p>}
        {status === "error" && <p className="text-sm text-red-600">Couldn't save. Try again.</p>}
      </form>

      <button onClick={signOut} className="mt-10 text-sm text-neutral-500 underline">
        Sign out
      </button>
    </>
  );
}