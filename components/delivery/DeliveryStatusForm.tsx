"use client";

import type { DeliveryStatus, OrderStatus } from "@prisma/client";
import { useActionState } from "react";
import { updateDeliveryStatusAction } from "@/app/actions/delivery";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult } from "@/lib/http";

type DeliveryMutationData = {
  orderId: string;
  deliveryStatus: DeliveryStatus;
  orderStatus: OrderStatus;
};

type State = ActionResult<DeliveryMutationData>;

const initialState: State = { ok: true };

const selectClasses =
  "block h-12 w-full rounded-xl border border-surface-border bg-white px-4 text-sm text-ink-900 shadow-sm outline-none transition-colors hover:border-brand-300 focus:border-brand-600 focus:ring-2 focus:ring-accent-600 disabled:cursor-not-allowed disabled:bg-surface-sunken";

export function DeliveryStatusForm({
  orderId,
  reference,
  currentStatus,
  orderStatus,
  availableStatuses,
}: {
  orderId: string;
  reference: string;
  currentStatus: DeliveryStatus;
  orderStatus: OrderStatus;
  availableStatuses: DeliveryStatus[];
}) {
  const [state, formAction, pending] = useActionState<State, FormData>(
    updateDeliveryStatusAction,
    initialState,
  );

  if (availableStatuses.length === 0) {
    return (
      <p className="rounded-xl border border-surface-border bg-surface-sunken px-4 py-3 text-sm text-ink-600">
        No further status changes are available for {reference}. Current delivery state:{" "}
        {currentStatus}. Order state: {orderStatus}.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="orderId" value={orderId} />

      <div className="space-y-2">
        <label htmlFor="status" className="block text-sm font-semibold text-ink-800">
          New delivery status
        </label>
        <select id="status" name="status" required defaultValue="" className={selectClasses}>
          <option value="" disabled>
            Select next status
          </option>
          {availableStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <Textarea
        id="notes"
        name="notes"
        label="Delivery notes"
        placeholder="Optional notes about this delivery"
        maxLength={500}
      />

      {state.message ? (
        <p
          role={state.ok ? "status" : "alert"}
          aria-live="polite"
          className="rounded-xl border border-surface-border bg-surface-sunken px-4 py-3 text-sm text-ink-700"
        >
          {state.message}
        </p>
      ) : null}

      <Button type="submit" disabled={pending} aria-busy={pending}>
        {pending ? "Updating…" : "Update delivery status"}
      </Button>
    </form>
  );
}

export default DeliveryStatusForm;
