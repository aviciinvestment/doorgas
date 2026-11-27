"use client";

import { useActionState } from "react";
import {
  createAddressAction,
  updateAddressAction,
} from "@/app/actions/customer";
import { ActionMessage } from "@/components/customer/ActionMessage";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ActionResult } from "@/lib/http";

export interface AddressFormValues {
  id: string;
  label: string | null;
  line1: string;
  city: string;
  state: string;
}

export function AddressForm({ address }: { address?: AddressFormValues }) {
  const action = address ? updateAddressAction : createAddressAction;
  const [state, formAction, pending] = useActionState(action, { ok: true } as ActionResult);

  return (
    <form action={formAction} className="space-y-4" aria-busy={pending}>
      {address ? <input type="hidden" name="id" value={address.id} /> : null}

      <Input
        id={address ? `address-label-${address.id}` : "address-label-new"}
        name="label"
        label="Label"
        placeholder="Home, office, or main market"
        defaultValue={address?.label ?? ""}
        maxLength={50}
        error={state.fieldErrors?.label?.[0]}
      />
      <Input
        id={address ? `address-line1-${address.id}` : "address-line1-new"}
        name="line1"
        label="Street address"
        placeholder="House number and street"
        defaultValue={address?.line1 ?? ""}
        required
        maxLength={200}
        error={state.fieldErrors?.line1?.[0]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id={address ? `address-city-${address.id}` : "address-city-new"}
          name="city"
          label="City"
          placeholder="Onitsha"
          defaultValue={address?.city ?? ""}
          required
          maxLength={100}
          error={state.fieldErrors?.city?.[0]}
        />
        <Input
          id={address ? `address-state-${address.id}` : "address-state-new"}
          name="state"
          label="State"
          placeholder="Anambra"
          defaultValue={address?.state ?? ""}
          required
          maxLength={100}
          error={state.fieldErrors?.state?.[0]}
        />
      </div>

      <ActionMessage state={state} />

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Saving…" : address ? "Save changes" : "Add address"}
      </Button>
    </form>
  );
}
