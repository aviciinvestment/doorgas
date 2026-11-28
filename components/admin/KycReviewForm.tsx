"use client";

import { useActionState } from "react";
import { reviewKycAction } from "@/app/actions/admin-kyc";
import { ActionMessage } from "@/components/admin/ActionMessage";
import { Button } from "@/components/ui/Button";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

export interface KycReviewFormProps {
  kind: "vendor" | "courier";
  submissionId: string;
  ownerEmail: string;
}

export function KycReviewForm({
  kind,
  submissionId,
  ownerEmail,
}: KycReviewFormProps) {
  const [state, formAction, pending] = useActionState(
    reviewKycAction,
    initialState,
  );

  return (
    <form action={formAction} className="min-w-[22rem] space-y-2">
      <input type="hidden" name="input" value={kind} />
      <input type="hidden" name="id" value={submissionId} />
      <label className="sr-only" htmlFor={`kyc-decision-${submissionId}`}>
        Decision for {ownerEmail}
      </label>
      <select
        id={`kyc-decision-${submissionId}`}
        name="decision"
        defaultValue="APPROVE"
        className="h-10 w-full rounded-xl border border-surface-border bg-white px-3 text-sm text-ink-900 dg-focus-ring"
      >
        <option value="APPROVE">Approve</option>
        <option value="REJECT">Reject</option>
      </select>
      <label className="sr-only" htmlFor={`kyc-notes-${submissionId}`}>
        Review notes for {ownerEmail}
      </label>
      <input
        id={`kyc-notes-${submissionId}`}
        name="notes"
        type="text"
        maxLength={2000}
        placeholder="Review notes"
        className="h-10 w-full rounded-xl border border-surface-border bg-white px-3 text-sm text-ink-900 dg-focus-ring"
      />
      <Button type="submit" size="sm" disabled={pending} aria-busy={pending}>
        {pending ? "Applying…" : "Apply decision"}
      </Button>
      <ActionMessage state={state} />
    </form>
  );
}

export default KycReviewForm;
