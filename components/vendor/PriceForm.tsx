"use client";

import { useActionState } from "react";
import { setVendorPriceAction } from "@/app/actions/vendor";
import { ActionFeedback } from "@/components/vendor/ActionFeedback";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

export function PriceForm({ currentPrice }: { currentPrice?: string }) {
  const [state, formAction, pending] = useActionState(setVendorPriceAction, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <Input
        id="pricePerKg"
        name="pricePerKg"
        label="Price per kilogram"
        type="number"
        min="0"
        step="0.01"
        inputMode="decimal"
        placeholder="0.00"
        defaultValue={currentPrice}
        required
        error={state.fieldErrors?.pricePerKg?.[0]}
        helperText="Enter the amount in naira. The new price replaces your current listed price."
      />
      <ActionFeedback state={state} />
      <Button type="submit" disabled={pending} aria-busy={pending}>
        {pending ? "Saving price…" : "Set new price"}
      </Button>
    </form>
  );
}
