"use client";

import { useActionState, useState } from "react";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import {
  signIn,
  signUp,
  signInWithGoogle,
  type AuthState,
} from "@/app/auth/actions";

const inputClass =
  "w-full rounded-xl border border-[#EAE5DF] bg-white px-4 py-3 text-sm text-[#292724] outline-none transition placeholder:text-[#B4AEA7] focus:border-[#C58D8D] focus:ring-2 focus:ring-[#D99DA0]/20";

type Mode = "signin" | "signup";

export default function AuthForm({
  next,
  initialError,
}: {
  next: string;
  initialError?: "confirm" | "oauth";
}) {
  const [mode, setMode] = useState<Mode>("signin");
  const isSignIn = mode === "signin";

  const [signInState, signInAction, signInPending] = useActionState<
    AuthState,
    FormData
  >(signIn, undefined);
  const [signUpState, signUpAction, signUpPending] = useActionState<
    AuthState,
    FormData
  >(signUp, undefined);

  const state = isSignIn ? signInState : signUpState;
  const pending = isSignIn ? signInPending : signUpPending;

  // Hide the last server result as soon as the person edits anything
  const [dismissed, setDismissed] = useState<AuthState>(undefined);
  const visible = state === dismissed ? undefined : state;
  const clearError = () => setDismissed(state);

  // Controlled fields, so nothing is wiped when the server returns an error
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showInitial, setShowInitial] = useState(!!initialError);

  const mismatch = !isSignIn && confirm.length > 0 && password !== confirm;
  const longEnough = password.length >= 8;
  const matches = confirm.length > 0 && password === confirm;

  const alreadyExists =
    !isSignIn &&
    !!visible?.error?.startsWith("That email already has an account");

  const switchMode = (m: Mode) => {
    clearError();
    setMode(m);
    setConfirm("");
    setShowInitial(false);
  };

  return (
    <div className="w-full">
      {/* Sign in / Create account switch */}
      <div
        role="tablist"
        aria-label="Sign in or create an account"
        className="mb-5 grid grid-cols-2 rounded-full bg-[#F4F0EB] p-1 text-sm"
      >
        {(
          [
            ["signin", "Sign in"],
            ["signup", "Create account"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => switchMode(value)}
            className={`rounded-full px-3 py-2 font-medium transition ${
              mode === value
                ? "bg-white text-[#292724] shadow-sm"
                : "text-[#827B74] hover:text-[#292724]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form
        action={isSignIn ? signInAction : signUpAction}
        className="space-y-4"
      >
        <input type="hidden" name="next" value={next} />

        <label className="block space-y-2">
          <span className="text-sm font-medium text-[#514C46]">Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError();
            }}
            className={inputClass}
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-[#514C46]">Password</span>
          <div className="relative">
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={isSignIn ? undefined : 8}
              autoComplete={isSignIn ? "current-password" : "new-password"}
              placeholder={isSignIn ? "Your password" : "At least 8 characters"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearError();
              }}
              className={`${inputClass} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#A29A91] hover:text-[#292724]"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        {!isSignIn && (
          <>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-[#514C46]">
                Confirm password
              </span>
              <input
                name="confirm"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                placeholder="Type it again"
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  clearError();
                }}
                aria-invalid={mismatch}
                className={`${inputClass} ${
                  mismatch
                    ? "border-red-300 focus:border-red-400 focus:ring-red-200/40"
                    : ""
                }`}
              />
            </label>

            {/* Live checklist */}
            <ul className="space-y-1.5 text-xs">
              <Rule ok={longEnough}>At least 8 characters</Rule>
              <Rule ok={matches} bad={mismatch}>
                Passwords match
              </Rule>
            </ul>
          </>
        )}

        {showInitial && !visible?.error && !visible?.message && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600"
          >
            {initialError === "oauth"
              ? "Google sign-in didn't work. Please try again."
              : "That confirmation link didn't work. Sign in, or create your account again to get a new link."}
          </p>
        )}

        {visible?.error && (
          <div
            role="alert"
            className="space-y-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600"
          >
            <p>{visible.error}</p>
            {alreadyExists && (
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="font-semibold text-[#A66E70] hover:underline"
              >
                Go to sign in
              </button>
            )}
          </div>
        )}

        {visible?.message && (
          <p
            role="status"
            className="rounded-xl bg-[#FAF2F0] px-4 py-3 text-sm text-[#654D49]"
          >
            {visible.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending || mismatch}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#292724] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#45413D] disabled:opacity-60"
        >
          {pending && <Loader2 size={15} className="animate-spin" />}
          {isSignIn ? "Sign in" : "Create account"}
        </button>
      </form>

      {/* Divider */}
      <div className="my-5 flex items-center gap-3 text-xs text-[#A29A91]">
        <span className="h-px flex-1 bg-[#EAE5DF]" />
        or
        <span className="h-px flex-1 bg-[#EAE5DF]" />
      </div>

      {/* Separate form: forms can't be nested */}
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-3 rounded-full border border-[#EAE5DF] bg-white px-6 py-3 text-sm font-semibold text-[#292724] transition hover:bg-[#F4F0EB]"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"
            />
            <path
              fill="#FBBC05"
              d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"
            />
          </svg>
          Continue with Google
        </button>
      </form>
    </div>
  );
}

function Rule({
  ok,
  bad,
  children,
}: {
  ok: boolean;
  bad?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li
      className={`flex items-center gap-2 ${
        ok ? "text-[#4F8A62]" : bad ? "text-red-500" : "text-[#A29A91]"
      }`}
    >
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
          ok
            ? "border-[#4F8A62] bg-[#4F8A62] text-white"
            : bad
              ? "border-red-400"
              : "border-[#D9D1CA]"
        }`}
      >
        {ok && <Check size={10} />}
      </span>
      {children}
    </li>
  );
}