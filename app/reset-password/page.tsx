"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState, useState } from "react";
import { resetPassword } from "@/app/actions/auth";
import type { ActionResult } from "@/lib/http";

type State = ActionResult<{ resetToken?: string }>;

const initialState: State = { ok: true };

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-red-700">
      {errors[0]}
    </p>
  );
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState(() => searchParams.get("token") ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [state, formAction, pending] = useActionState(resetPassword, initialState);

  return (
    <>
      {state.message && (
        <p
          role={state.ok ? "status" : "alert"}
          className={`mt-6 rounded-lg border px-4 py-3 text-sm leading-relaxed ${
            state.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {state.message}
        </p>
      )}

      <form action={formAction} className="mt-7 space-y-5" noValidate>
        <input type="hidden" name="resetToken" value={token} />
        <input type="hidden" name="newPassword" value={password} />

        <div>
          <label htmlFor="token" className="block text-sm font-medium">
            Reset token
          </label>
          <input
            id="token"
            name="token"
            type="text"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            autoComplete="off"
            required
            aria-invalid={Boolean(state.fieldErrors?.token)}
            aria-describedby={state.fieldErrors?.token ? "token-error" : undefined}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
          />
          <FieldError id="token" errors={state.fieldErrors?.token} />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium">
            New password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
            aria-invalid={Boolean(state.fieldErrors?.password)}
            aria-describedby={state.fieldErrors?.password ? "password-error" : undefined}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
          />
          <FieldError id="password" errors={state.fieldErrors?.password} />
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium">
            Confirm new password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
            aria-describedby={
              state.fieldErrors?.confirmPassword ? "confirmPassword-error" : undefined
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
          />
          <FieldError id="confirmPassword" errors={state.fieldErrors?.confirmPassword} />
        </div>

        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Resetting password…" : "Reset password"}
        </button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6 sm:py-14">
      <div className="mx-auto w-full max-w-lg">
        <Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900">
          <span aria-hidden="true">←</span>
          Back to sign in
        </Link>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Account recovery
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Set a new password</h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter your reset token and choose a new password. Resetting ends all active sessions.
          </p>

          <Suspense
            fallback={
              <p role="status" className="mt-6 text-sm text-slate-600">
                Loading reset form…
              </p>
            }
          >
            <ResetPasswordForm />
          </Suspense>

          <p className="mt-6 text-center text-sm text-slate-600">
            Need another token?{" "}
            <Link
              href="/forgot-password"
              className="font-semibold text-emerald-700 hover:text-emerald-800 focus:outline-none focus:underline"
            >
              Request a reset
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
