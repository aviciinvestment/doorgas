"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { resendVerificationAction, verifyEmailAction } from "@/app/actions/auth";

type State = Awaited<ReturnType<typeof verifyEmailAction>>;

type VerifyEmailFormProps = {
  email: string;
  statusSent?: boolean;
};

const initialState: State = { ok: true };

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-red-700">
      {errors[0]}
    </p>
  );
}

function StateMessage({ state }: { state: State }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-lg border px-4 py-3 text-sm leading-relaxed ${
        state.ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {state.message}
    </p>
  );
}

export function VerifyEmailForm({ email, statusSent }: VerifyEmailFormProps) {
  const [emailValue, setEmailValue] = useState(email);
  const [verifyState, verifyAction, verifying] = useActionState(
    verifyEmailAction,
    initialState,
  );
  const [resendState, resendAction, resending] = useActionState(
    resendVerificationAction,
    initialState,
  );

  return (
    <div className="mt-7 space-y-5">
      {statusSent && (
        <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          We sent a 6-digit verification code to <strong className="font-semibold">{email}</strong>.
          Enter it below. The code expires in 10 minutes.
        </p>
      )}

      <StateMessage state={verifyState} />
      <StateMessage state={resendState} />

      <form action={verifyAction} className="space-y-5" noValidate>
        <div>
          <label htmlFor="verify-email" className="block text-sm font-medium">
            Email address
          </label>
          <input
            id="verify-email"
            name="email"
            type="email"
            value={emailValue}
            onChange={(event) => setEmailValue(event.target.value)}
            autoComplete="email"
            inputMode="email"
            required
            aria-invalid={Boolean(verifyState.fieldErrors?.email)}
            aria-describedby={verifyState.fieldErrors?.email ? "verify-email-error" : undefined}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
          />
          <FieldError id="verify-email" errors={verifyState.fieldErrors?.email} />
        </div>

        <div>
          <label htmlFor="code" className="block text-sm font-medium">
            6-digit code
          </label>
          <input
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            pattern="[0-9]{6}"
            minLength={6}
            maxLength={6}
            autoComplete="one-time-code"
            required
            aria-invalid={Boolean(verifyState.fieldErrors?.code)}
            aria-describedby={verifyState.fieldErrors?.code ? "code-error" : undefined}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base tracking-[0.3em] shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
          />
          <FieldError id="code" errors={verifyState.fieldErrors?.code} />
        </div>

        <button
          type="submit"
          disabled={verifying}
          aria-busy={verifying}
          className="w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {verifying ? "Verifying…" : "Verify email"}
        </button>
      </form>

      <form action={resendAction} className="border-t border-slate-200 pt-5" noValidate>
        <input type="hidden" name="email" value={emailValue} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            Didn&apos;t receive a code?{" "}
            <Link
              href="/login"
              className="font-medium text-emerald-700 hover:text-emerald-800 focus:outline-none focus:underline"
            >
              Return to sign in
            </Link>
          </p>
          <button
            type="submit"
            disabled={resending}
            aria-busy={resending}
            className="min-h-11 shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {resending ? "Sending…" : "Resend code"}
          </button>
        </div>
        <FieldError id="resend-email" errors={resendState.fieldErrors?.email} />
      </form>
    </div>
  );
}

export default VerifyEmailForm;
