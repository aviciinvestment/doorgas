"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/actions/auth";
import type { ActionResult } from "@/lib/http";

type State = ActionResult<object>;

const initialState: State = { ok: true };

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-red-700">
      {errors[0]}
    </p>
  );
}

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialState);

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
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Forgot your password?</h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter your email address and we will send you a secure password reset link.
          </p>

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
            <div>
              <label htmlFor="email" className="block text-sm font-medium">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                required
                aria-invalid={Boolean(state.fieldErrors?.email)}
                aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
              />
              <FieldError id="email" errors={state.fieldErrors?.email} />
            </div>

            <button
              type="submit"
              disabled={pending}
              aria-busy={pending}
              className="w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? "Submitting…" : "Request password reset"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Remembered it?{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-700 hover:text-emerald-800 focus:outline-none focus:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
