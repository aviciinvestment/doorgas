"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState } from "react";
import { login } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { ActionResult } from "@/lib/http";

type State = ActionResult<{
  verifyEmailUrl?: string;
}>;

const initialState: State = { ok: true };

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-danger-dark">
      {errors[0]}
    </p>
  );
}

function LoginForm() {
  const searchParams = useSearchParams();
  const [state, formAction, pending] = useActionState(login, initialState);
  const emailError = state.fieldErrors?.email;
  const passwordError = state.fieldErrors?.password;
  const resetSuccess = searchParams.get("reset") === "success";
  const verified = searchParams.get("verified") === "1";
  const verifyRequired = searchParams.get("verify") === "required";
  const hasStatus = resetSuccess || verified || verifyRequired;

  return (
    <main className="min-h-screen bg-surface-base text-ink-900 dg-enter">
      <div className="mx-auto grid min-h-screen w-full max-w-6xl lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hidden flex-col justify-between bg-brand-950 px-12 py-14 text-white lg:flex">
          <Link
            href="/"
            aria-label="DoorGas home"
            className="inline-flex w-fit rounded-xl dg-focus-ring"
          >
            <BrandLogo inverse />
          </Link>

          <div className="max-w-md">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-300">
              Cooking gas, made simple
            </p>
            <h2 className="mt-4 text-4xl font-semibold leading-tight">
              Find verified gas vendors, order, and get delivered.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-brand-100/80">
              DoorGas connects Onitsha households and businesses with trusted gas suppliers.
            </p>
          </div>

          <p className="text-xs text-brand-100/70">
            DISCOVER → FOLLOW → ORDER → PAY → GET DELIVERED
          </p>
        </section>

        <section className="flex items-center justify-center px-4 py-10 sm:px-8 lg:px-12">
          <div className="w-full max-w-md">
            <Link
              href="/"
              aria-label="DoorGas home"
              className="inline-flex rounded-xl dg-focus-ring lg:hidden"
            >
              <BrandLogo />
            </Link>

            <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:mt-0">Welcome back</h1>
            <p className="mt-2 text-sm text-ink-600">Sign in to continue to your DoorGas account.</p>

            {hasStatus && (
              <p
                role="status"
                className="mt-5 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900"
              >
                {resetSuccess && "Your password has been reset. You can sign in now."}
                {verified && "Your email is verified. You can sign in now."}
                {verifyRequired && (
                  <>
                    Verify your email before signing in.{" "}
                    <Link
                      href="/verify-email"
                      className="font-semibold text-brand-700 underline underline-offset-4 focus:outline-none"
                    >
                      Open the verification page
                    </Link>
                  </>
                )}
              </p>
            )}

            {state.message && (
              <p
                role={state.ok ? "status" : "alert"}
                className={`mt-5 rounded-lg border px-4 py-3 text-sm ${
                  state.ok
                    ? "border-brand-200 bg-brand-50 text-brand-800"
                    : "border-danger-light bg-danger-light text-danger-dark"
                }`}
              >
                {state.message}
              </p>
            )}

            {state.data?.verifyEmailUrl && (
              <p className="mt-3 text-sm text-ink-700">
                <Link
                  href={state.data.verifyEmailUrl}
                  className="font-semibold text-brand-700 underline underline-offset-4 focus:outline-none"
                >
                  Go to email verification
                </Link>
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
                  className="mt-1.5 w-full rounded-lg border border-surface-border bg-surface-raised px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-200"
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
                    className="text-xs font-medium text-brand-700 hover:text-brand-800 focus:outline-none focus:underline"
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
                  className="mt-1.5 w-full rounded-lg border border-surface-border bg-surface-raised px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-200"
                />
                <FieldError id="password" errors={passwordError} />
              </div>

              <button
                type="submit"
                disabled={pending}
                aria-busy={pending}
                className="w-full rounded-lg bg-brand-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-accent-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? "Signing in…" : "Sign in"}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-ink-600">
              New to DoorGas?{" "}
              <Link
                href="/register/customer"
                className="font-semibold text-brand-700 hover:text-brand-800 focus:outline-none focus:underline"
              >
                Create a customer account
              </Link>
            </p>
            <p className="mt-2 text-center text-sm text-ink-600">
              Selling gas?{" "}
              <Link
                href="/register/vendor"
                className="font-semibold text-brand-700 hover:text-brand-800 focus:outline-none focus:underline"
              >
                Register your business
              </Link>
            </p>
            <p className="mt-2 text-center text-sm text-ink-600">
              Delivering with DoorGas?{" "}
              <Link
                href="/register/logistics"
                className="font-semibold text-brand-700 hover:text-brand-800 focus:outline-none focus:underline"
              >
                Register as logistics personnel
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-surface-base px-4 text-sm text-ink-600">
          Loading sign in…
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
