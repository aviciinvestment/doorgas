"use client";

import { useActionState } from "react";
import { submitReviewAction } from "@/app/actions/customer";
import { ActionMessage } from "@/components/customer/ActionMessage";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult } from "@/lib/http";

export interface ReviewOrderOption {
  id: string;
  label: string;
}

export function ReviewForm({ orders }: { orders: ReviewOrderOption[] }) {
  const [state, formAction, pending] = useActionState(submitReviewAction, {
    ok: true,
  } as ActionResult);
  const orderError = state.fieldErrors?.orderId?.[0];
  const ratingError = state.fieldErrors?.rating?.[0];

  return (
    <form action={formAction} className="space-y-5" aria-busy={pending}>
      <div className="space-y-2">
        <label htmlFor="review-order" className="block text-sm font-semibold text-ink-800">
          Delivered order
          <span aria-hidden="true" className="ml-1 text-danger">
            *
          </span>
        </label>
        <select
          id="review-order"
          name="orderId"
          defaultValue=""
          required
          aria-invalid={orderError ? true : undefined}
          aria-describedby={orderError ? "review-order-error" : undefined}
          className="block h-12 w-full rounded-xl border border-surface-border bg-white px-4 text-sm text-ink-900 shadow-sm outline-none transition-colors hover:border-brand-300 focus:border-brand-600 focus:ring-2 focus:ring-accent-600 focus:ring-offset-2 focus:ring-offset-white disabled:cursor-not-allowed disabled:bg-surface-sunken"
        >
          <option value="" disabled>
            Choose an order
          </option>
          {orders.map((order) => (
            <option key={order.id} value={order.id}>
              {order.label}
            </option>
          ))}
        </select>
        {orderError ? (
          <p id="review-order-error" role="alert" className="text-xs font-medium text-danger-dark">
            {orderError}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="review-rating" className="block text-sm font-semibold text-ink-800">
          Rating
          <span aria-hidden="true" className="ml-1 text-danger">
            *
          </span>
        </label>
        <select
          id="review-rating"
          name="rating"
          defaultValue="5"
          required
          aria-invalid={ratingError ? true : undefined}
          aria-describedby={ratingError ? "review-rating-error" : undefined}
          className="block h-12 w-full rounded-xl border border-surface-border bg-white px-4 text-sm text-ink-900 shadow-sm outline-none transition-colors hover:border-brand-300 focus:border-brand-600 focus:ring-2 focus:ring-accent-600 focus:ring-offset-2 focus:ring-offset-white"
        >
          <option value="5">5 — Excellent</option>
          <option value="4">4 — Good</option>
          <option value="3">3 — Average</option>
          <option value="2">2 — Poor</option>
          <option value="1">1 — Very poor</option>
        </select>
        {ratingError ? (
          <p id="review-rating-error" role="alert" className="text-xs font-medium text-danger-dark">
            {ratingError}
          </p>
        ) : null}
      </div>

      <Textarea
        id="review-comment"
        name="comment"
        label="Comment"
        placeholder="Share what worked well or what could improve."
        maxLength={1000}
        error={state.fieldErrors?.comment?.[0]}
      />

      <ActionMessage state={state} />

      <Button type="submit" disabled={pending || orders.length === 0}>
        {pending ? "Submitting…" : "Submit review"}
      </Button>
    </form>
  );
}
