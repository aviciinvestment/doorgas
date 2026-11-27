"use client";

import { useActionState } from "react";
import { advanceOrderAction } from "@/app/actions/vendor";
import { ActionFeedback } from "@/components/vendor/ActionFeedback";
import { Button, type ButtonVariant } from "@/components/ui/Button";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;
type NextStatus = "ACCEPTED" | "REJECTED" | "PREPARING" | "READY_FOR_DELIVERY";
type ActionDefinition = { status: NextStatus; label: string; variant: ButtonVariant };

const initialState: State = { ok: true };

const actionsByStatus: Record<string, readonly ActionDefinition[]> = {
  AWAITING_VENDOR_ACCEPTANCE: [
    { status: "ACCEPTED", label: "Accept", variant: "primary" },
    { status: "REJECTED", label: "Reject", variant: "danger" },
  ],
  ACCEPTED: [{ status: "PREPARING", label: "Start preparing", variant: "primary" }],
  PREPARING: [
    { status: "READY_FOR_DELIVERY", label: "Mark ready", variant: "primary" },
  ],
};

export function VendorOrderActions({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const [state, formAction, pending] = useActionState(advanceOrderAction, initialState);
  const actions = actionsByStatus[status] ?? [];

  if (actions.length === 0) {
    return <span className="text-xs text-ink-400">No action available</span>;
  }

  return (
    <div className="flex min-w-[9rem] flex-col gap-1.5">
      {actions.map((action) => (
        <form key={action.status} action={formAction}>
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="nextStatus" value={action.status} />
          <Button
            type="submit"
            size="sm"
            variant={action.variant}
            fullWidth
            disabled={pending}
            aria-busy={pending}
          >
            {pending ? "Working…" : action.label}
          </Button>
        </form>
      ))}
      <ActionFeedback state={state} />
    </div>
  );
}
