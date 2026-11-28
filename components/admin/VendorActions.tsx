"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  reviewVendorAction,
  toggleVendorActiveAction,
} from "@/app/actions/admin";
import { ActionMessage } from "@/components/admin/ActionMessage";
import { Button } from "@/components/ui/Button";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

export interface VendorActionsProps {
  vendorId: string;
  active: boolean;
  businessName: string;
}

export function VendorActions({ vendorId, active, businessName }: VendorActionsProps) {
  const [reviewState, reviewFormAction, reviewPending] = useActionState(
    reviewVendorAction,
    initialState,
  );
  const [toggleState, toggleFormAction, togglePending] = useActionState(
    async (_state: State, formData: FormData) => toggleVendorActiveAction(formData),
    initialState,
  );

  return (
    <div className="min-w-[19rem] space-y-2">
      <form
        action={reviewFormAction}
        className="flex flex-wrap items-center gap-2"
      >
        <input type="hidden" name="vendorId" value={vendorId} />
        <label className="sr-only" htmlFor={`decision-${vendorId}`}>
          Review decision for {businessName}
        </label>
        <select
          id={`decision-${vendorId}`}
          name="decision"
          defaultValue="APPROVE"
          className="h-10 rounded-xl border border-surface-border bg-white px-3 text-sm text-ink-900 dg-focus-ring"
        >
          <option value="APPROVE">Approve</option>
          <option value="REJECT">Reject</option>
          <option value="SUSPEND">Suspend</option>
        </select>
        <label className="sr-only" htmlFor={`notes-${vendorId}`}>
          Review notes for {businessName}
        </label>
        <input
          id={`notes-${vendorId}`}
          name="notes"
          type="text"
          maxLength={1000}
          placeholder="Review notes"
          className="h-10 w-32 rounded-xl border border-surface-border bg-white px-3 text-sm dg-focus-ring"
        />
        <Button type="submit" size="sm" disabled={reviewPending}>
          Apply
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <form action={toggleFormAction}>
          <input type="hidden" name="vendorId" value={vendorId} />
          <input type="hidden" name="active" value={active ? "false" : "true"} />
          <Button
            type="submit"
            size="sm"
            variant={active ? "ghost" : "secondary"}
            disabled={togglePending}
          >
            {active ? "Deactivate" : "Reinstate"}
          </Button>
        </form>
        <Link
          href={`/admin/vendors/${vendorId}`}
          className="inline-flex h-9 items-center justify-center rounded-xl border border-surface-border bg-white px-4 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 dg-focus-ring"
        >
          Edit details
        </Link>
      </div>

      <ActionMessage state={reviewState} />
      <ActionMessage state={toggleState} />
    </div>
  );
}

export default VendorActions;
