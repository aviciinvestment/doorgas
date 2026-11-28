import Link from "next/link";
import VerifyEmailForm from "@/components/auth/VerifyEmailForm";

export const dynamic = "force-dynamic";

type VerifyEmailPageProps = {
  searchParams: Promise<{
    email?: string | string[];
    status?: string | string[];
  }>;
};

function firstValue(value?: string | string[]): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const params = await searchParams;
  const email = firstValue(params.email).trim();
  const statusSent = firstValue(params.status) === "sent";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6 sm:py-14">
      <div className="mx-auto w-full max-w-lg">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 focus:outline-none focus:underline"
        >
          <span aria-hidden="true">←</span>
          Back to sign in
        </Link>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Account verification
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Verify your email</h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter the 6-digit code we sent to confirm your address and activate your account.
          </p>

          <VerifyEmailForm email={email} statusSent={statusSent} />

          <p className="mt-7 text-center text-sm text-slate-600">
            Need to use a different address?{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-700 hover:text-emerald-800 focus:outline-none focus:underline"
            >
              Return to sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
