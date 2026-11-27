"use client";

import { useActionState } from "react";
import { updateOrderAdminAction } from "@/app/actions/admin";
import { ActionMessage } from "@/components/admin/ActionMessage";
import { Button } from "@/components/ui/Button";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

export interface OrderActionsProps {
  orderId: string;
  reference: string;
  canCancel: boolean;
  canRefund: boolean;
}

export function OrderActions({
  orderId,
  reference,
  canCancel,
  canRefund,
}: OrderActionsProps) {
  const [state, formAction, pending] = useActionState(
    updateOrderAdminAction,
    initialState,
  );

  return (
    <div className="min-w-[18rem] space-y-2">
      {canCancel ? (
        <form
          action={formAction}
          className="flex flex-wrap items-center gap-2"
        >
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="target" value="CANCELLED" />
          <label className="sr-only" htmlFor={`cancel-reason-${orderId}`}>
            Cancellation reason for {reference}
          </label>
          <input
            id={`cancel-reason-${orderId}`}
            name="reason"
            type="text"
            required
            minLength={3}
            maxLength={500}
            placeholder="Cancellation reason"
            className="h-10 w-40 rounded-xl border border-surface-border bg-white px-3 text-sm dg-focus-ring"
          />
          <Button type="submit" size="sm" variant="danger" disabled={pending}>
            Cancel order
          </Button>
        </form>
      ) : null}

      {canRefund ? (
        <form
          action={formAction}
          className="flex flex-wrap items-center gap-2"
        >
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="target" value="REFUNDED" />
          <label className="sr-only" htmlFor={`refund-reference-${orderId}`}>
            Paystack refund reference for {reference}
          </label>
          <input
            id={`refund-reference-${orderId}`}
            name="refundReference"
            type="text"
            required
            minLength={6}
            maxLength={100}
            placeholder="Paystack refund reference"
            className="h-10 w-48 rounded-xl border border-surface-border bg-white px-3 text-sm dg-focus-ring"
          />
          <label className="sr-only" htmlFor={`refund-reason-${orderId}`}>
            Refund reason for {reference}
          </label>
          <input
            id={`refund-reason-${orderId}`}
            name="reason"
            type="text"
            required
            minLength={3}
            maxLength={500}
            placeholder="Refund reason"
            className="h-10 w-32 rounded-xl border border-surface-border bg-white px-3 text-sm dg-focus-ring"
          />
          <Button type="submit" size="sm" variant="secondary" disabled={pending}>
            Record refund
          </Button>
        </form>
      ) : null}

      <ActionMessage state={state} />
    </div>
  );
}

export default OrderActions;
