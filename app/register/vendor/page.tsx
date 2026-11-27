"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerVendor } from "@/app/actions/auth";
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

export default function VendorRegisterPage() {
  const [state, formAction, pending] = useActionState(registerVendor, initialState);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6 sm:py-14">
      <div className="mx-auto w-full max-w-2xl">
        <Link href="/" className="inline-flex items-center gap-2 font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            D
          </span>
          DoorGas
        </Link>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Vendor registration
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Register your gas business</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your business starts as Pending Verification and is reviewed by DoorGas before approval.
          </p>

          {state.message && (
            <p
              role={state.ok ? "status" : "alert"}
              className={`mt-6 rounded-lg border px-4 py-3 text-sm ${
                state.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {state.message}
            </p>
          )}

          <form action={formAction} className="mt-7 grid gap-5 sm:grid-cols-2" noValidate>
            <div className="sm:col-span-2">
              <label htmlFor="businessName" className="block text-sm font-medium">
                Business name
              </label>
              <input
                id="businessName"
                name="businessName"
                type="text"
                autoComplete="organization"
                required
                aria-invalid={Boolean(state.fieldErrors?.businessName)}
                aria-describedby={state.fieldErrors?.businessName ? "businessName-error" : undefined}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
              />
              <FieldError id="businessName" errors={state.fieldErrors?.businessName} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="location" className="block text-sm font-medium">
                Business location
              </label>
              <input
                id="location"
                name="location"
                type="text"
                autoComplete="address-level2"
                placeholder="e.g. Main Market, Onitsha"
                required
                aria-invalid={Boolean(state.fieldErrors?.location)}
                aria-describedby={state.fieldErrors?.location ? "location-error" : undefined}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
              />
              <FieldError id="location" errors={state.fieldErrors?.location} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="description" className="block text-sm font-medium">
                Business description <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                maxLength={1000}
                aria-invalid={Boolean(state.fieldErrors?.description)}
                aria-describedby={state.fieldErrors?.description ? "description-error" : undefined}
                className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
              />
              <FieldError id="description" errors={state.fieldErrors?.description} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="name" className="block text-sm font-medium">
                Owner full name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                aria-invalid={Boolean(state.fieldErrors?.name)}
                aria-describedby={state.fieldErrors?.name ? "name-error" : undefined}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
              />
              <FieldError id="name" errors={state.fieldErrors?.name} />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium">
                Business email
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

            <div>
              <label htmlFor="phone" className="block text-sm font-medium">
                Phone number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                required
                aria-invalid={Boolean(state.fieldErrors?.phone)}
                aria-describedby={state.fieldErrors?.phone ? "phone-error" : undefined}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
              />
              <FieldError id="phone" errors={state.fieldErrors?.phone} />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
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
                Confirm password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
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

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={pending}
                aria-busy={pending}
                className="w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? "Submitting application…" : "Register as vendor"}
              </button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Looking for gas?{" "}
            <Link
              href="/register/customer"
              className="font-semibold text-emerald-700 hover:text-emerald-800 focus:outline-none focus:underline"
            >
              Create a customer account
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
