"use client";

import type { DeliveryStatus, OrderStatus } from "@prisma/client";
import { useActionState } from "react";
import { assignDeliveryAction } from "@/app/actions/delivery";
import { Button } from "@/components/ui/Button";
import type { ActionResult } from "@/lib/http";

export type AssignableOrder = {
  id: string;
  reference: string;
  formattedTotal: string;
  deliveryAddress: string;
  customerName: string;
};

export type AssignablePersonnelOption = {
  id: string;
  name: string;
  phone: string | null;
};

type DeliveryMutationData = {
  orderId: string;
  deliveryStatus: DeliveryStatus;
  orderStatus: OrderStatus;
};

type State = ActionResult<DeliveryMutationData>;

const initialState: State = { ok: true };

const selectClasses =
  "block h-12 w-full rounded-xl border border-surface-border bg-white px-4 text-sm text-ink-900 shadow-sm outline-none transition-colors hover:border-brand-300 focus:border-brand-600 focus:ring-2 focus:ring-accent-600 disabled:cursor-not-allowed disabled:bg-surface-sunken";

export function AssignDeliveryForm({
  orders,
  personnel,
}: {
  orders: AssignableOrder[];
  personnel: AssignablePersonnelOption[];
}) {
  const [state, formAction, pending] = useActionState<State, FormData>(
    assignDeliveryAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="orderId" className="block text-sm font-semibold text-ink-800">
          Order ready for delivery
        </label>
        <select id="orderId" name="orderId" required defaultValue="" className={selectClasses}>
          <option value="" disabled>
            Select an order
          </option>
          {orders.map((order) => (
            <option key={order.id} value={order.id}>
              {order.reference} — {order.customerName} — {order.deliveryAddress} —{" "}
              {order.formattedTotal}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor="personnelId" className="block text-sm font-semibold text-ink-800">
          Delivery personnel
        </label>
        <select
          id="personnelId"
          name="personnelId"
          required
          defaultValue=""
          className={selectClasses}
        >
          <option value="" disabled>
            Select personnel
          </option>
          {personnel.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
              {person.phone ? ` — ${person.phone}` : ""}
            </option>
          ))}
        </select>
      </div>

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
        {pending ? "Assigning…" : "Assign delivery"}
      </Button>
    </form>
  );
}

export default AssignDeliveryForm;
