"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useState, useTransition } from "react";
import {
  initializePaymentAction,
  verifyPaymentAction,
} from "@/app/actions/payment";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ActionResult } from "@/lib/http";

type PaymentData = {
  reference: string;
  authorizationUrl?: string;
  accessCode?: string;
  verified?: boolean;
};

type PaymentState = ActionResult<PaymentData>;

export type PaymentPanelProps = {
  reference: string;
  formattedTotal: string;
  orderStatus: string;
  paymentStatus: string;
  accessCode: string | null;
  environmentReady: boolean;
  verified: boolean;
};

const initialState: PaymentState = { ok: true };

export function PaymentPanel({
  reference,
  formattedTotal,
  orderStatus,
  paymentStatus,
  accessCode,
  environmentReady,
  verified,
}: PaymentPanelProps) {
  const router = useRouter();
  const [initializeState, initialize, initializing] = useActionState<
    PaymentState,
    FormData
  >((_previous, _formData) => initializePaymentAction(reference), initialState);
  const [verifyState, setVerifyState] = useState<PaymentState | null>(null);
  const [verifying, startVerification] = useTransition();

  const isVerified =
    verified ||
    initializeState.data?.verified === true ||
    verifyState?.data?.verified === true;

  const verify = useCallback(() => {
    if (isVerified) return;
    startVerification(async () => {
      const result = await verifyPaymentAction(reference);
      setVerifyState(result);
      if (result.ok && result.data?.verified === true) router.refresh();
    });
  }, [isVerified, reference, router]);

  useEffect(() => {
    if (!environmentReady || isVerified) return;
    const interval = window.setInterval(() => {
      verify();
    }, 15000);
    return () => window.clearInterval(interval);
  }, [environmentReady, isVerified, verify]);

  const authorizationUrl =
    initializeState.data?.authorizationUrl ??
    (accessCode
      ? `https://checkout.paystack.com/${encodeURIComponent(accessCode)}`
      : null);
  const currentAccessCode = initializeState.data?.accessCode ?? accessCode;
  const message =
    verifyState?.message ?? (initializeState.ok ? undefined : initializeState.message);

  return (
    <Card
      title="Complete your payment"
      description={`Amount due: ${formattedTotal}`}
      headerAction={<StatusBadge status={isVerified ? "PAYMENT CONFIRMED" : orderStatus} />}
      className="w-full"
    >
      <div className="space-y-6">
        {!environmentReady ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
          >
            Payments are unavailable because <strong>PAYSTACK_SECRET_KEY</strong> is not
            configured on the server. Add it to the environment before accepting payments.
          </div>
        ) : null}

        {isVerified ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800"
          >
            Payment confirmed by Paystack. Your vendor has been notified.
          </div>
        ) : null}

        {message ? (
          <p
            role={verifyState?.ok === false || initializeState.ok === false ? "alert" : "status"}
            aria-live="polite"
            className="rounded-xl border border-surface-border bg-surface-sunken px-4 py-3 text-sm text-ink-700"
          >
            {message}
          </p>
        ) : null}

        {!isVerified ? (
          <form action={initialize} className="flex flex-col gap-3 sm:flex-row">
            <Button type="submit" disabled={initializing || !environmentReady} fullWidth>
              {initializing ? "Starting payment…" : "Pay with Paystack"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={verify}
              disabled={verifying || !environmentReady}
              aria-busy={verifying}
              fullWidth
            >
              {verifying ? "Checking…" : "Check payment status"}
            </Button>
          </form>
        ) : null}

        {authorizationUrl && !isVerified ? (
          <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-4">
            <p className="text-sm font-semibold text-brand-900">Paystack checkout ready</p>
            <p className="mt-1 text-sm leading-6 text-brand-800">
              Open the secure checkout page to complete this payment.
            </p>
            <Link
              href={authorizationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex text-sm font-semibold text-brand-800 underline underline-offset-4 dg-focus-ring"
            >
              Continue to Paystack
            </Link>
            {currentAccessCode ? (
              <p className="mt-3 break-all text-xs text-brand-800">
                Access code: <span className="font-mono">{currentAccessCode}</span>
              </p>
            ) : null}
          </div>
        ) : null}

        <dl className="grid gap-4 border-t border-surface-border pt-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
              Order reference
            </dt>
            <dd className="mt-1 break-all font-mono text-sm text-ink-900">{reference}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
              Payment record
            </dt>
            <dd className="mt-1">
              <Badge tone={isVerified ? "success" : "warning"}>
                {isVerified ? "SERVER VERIFIED" : paymentStatus}
              </Badge>
            </dd>
          </div>
        </dl>
      </div>
    </Card>
  );
}

export default PaymentPanel;
