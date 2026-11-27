"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";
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

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, initialState);
  const emailError = state.fieldErrors?.email;
  const passwordError = state.fieldErrors?.password;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto grid min-h-screen w-full max-w-6xl lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hidden flex-col justify-between bg-slate-900 px-12 py-14 text-white lg:flex">
          <Link href="/" className="inline-flex w-fit items-center gap-2 text-xl font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-slate-950">
              D
            </span>
            DoorGas
          </Link>

          <div className="max-w-md">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-300">
              Cooking gas, made simple
            </p>
            <h2 className="mt-4 text-4xl font-semibold leading-tight">
              Find verified gas vendors, order, and get delivered.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-slate-300">
              DoorGas connects Onitsha households and businesses with trusted gas suppliers.
            </p>
          </div>

          <p className="text-xs text-slate-400">
            DISCOVER → FOLLOW → ORDER → PAY → GET DELIVERED
          </p>
        </section>

        <section className="flex items-center justify-center px-4 py-10 sm:px-8 lg:px-12">
          <div className="w-full max-w-md">
            <Link href="/" className="inline-flex items-center gap-2 font-semibold lg:hidden">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                D
              </span>
              DoorGas
            </Link>

            <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:mt-0">Welcome back</h1>
            <p className="mt-2 text-sm text-slate-600">Sign in to continue to your DoorGas account.</p>

            {state.message && (
              <p
                role={state.ok ? "status" : "alert"}
                className={`mt-5 rounded-lg border px-4 py-3 text-sm ${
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
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? "email-error" : undefined}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
                />
                <FieldError id="email" errors={emailError} />
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="password" className="block text-sm font-medium">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-emerald-700 hover:text-emerald-800 focus:outline-none focus:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? "password-error" : undefined}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
                />
                <FieldError id="password" errors={passwordError} />
              </div>

              <button
                type="submit"
                disabled={pending}
                aria-busy={pending}
                className="w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? "Signing in…" : "Sign in"}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-slate-600">
              New to DoorGas?{" "}
              <Link
                href="/register/customer"
                className="font-semibold text-emerald-700 hover:text-emerald-800 focus:outline-none focus:underline"
              >
                Create a customer account
              </Link>
            </p>
            <p className="mt-2 text-center text-sm text-slate-600">
              Selling gas?{" "}
              <Link
                href="/register/vendor"
                className="font-semibold text-emerald-700 hover:text-emerald-800 focus:outline-none focus:underline"
              >
                Register your business
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
