"use client";

import { useActionState } from "react";
import { submitComplaintAction } from "@/app/actions/customer";
import { ActionMessage } from "@/components/customer/ActionMessage";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult } from "@/lib/http";

export interface ComplaintOrderOption {
  id: string;
  label: string;
}

export function ComplaintForm({ orders }: { orders: ComplaintOrderOption[] }) {
  const [state, formAction, pending] = useActionState(submitComplaintAction, {
    ok: true,
  } as ActionResult);
  const orderError = state.fieldErrors?.orderId?.[0];

  return (
    <form action={formAction} className="space-y-5" aria-busy={pending}>
      <Input
        id="complaint-subject"
        name="subject"
        label="Subject"
        placeholder="What went wrong?"
        required
        minLength={3}
        maxLength={150}
        error={state.fieldErrors?.subject?.[0]}
      />

      <Textarea
        id="complaint-description"
        name="description"
        label="Description"
        placeholder="Tell us what happened so we can investigate."
        required
        minLength={10}
        maxLength={2000}
        error={state.fieldErrors?.description?.[0]}
      />

      <div className="space-y-2">
        <label htmlFor="complaint-order" className="block text-sm font-semibold text-ink-800">
          Related order <span className="font-normal text-ink-500">(optional)</span>
        </label>
        <select
          id="complaint-order"
          name="orderId"
          defaultValue=""
          aria-invalid={orderError ? true : undefined}
          aria-describedby={orderError ? "complaint-order-error" : undefined}
          className="block h-12 w-full rounded-xl border border-surface-border bg-white px-4 text-sm text-ink-900 shadow-sm outline-none transition-colors hover:border-brand-300 focus:border-brand-600 focus:ring-2 focus:ring-accent-600 focus:ring-offset-2 focus:ring-offset-white disabled:cursor-not-allowed disabled:bg-surface-sunken"
        >
          <option value="">No specific order</option>
          {orders.map((order) => (
            <option key={order.id} value={order.id}>
              {order.label}
            </option>
          ))}
        </select>
        {orderError ? (
          <p id="complaint-order-error" role="alert" className="text-xs font-medium text-danger-dark">
            {orderError}
          </p>
        ) : null}
      </div>

      <ActionMessage state={state} />

      <Button type="submit" disabled={pending}>
        {pending ? "Submitting…" : "Submit complaint"}
      </Button>
    </form>
  );
}
