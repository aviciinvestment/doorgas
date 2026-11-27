"use client";

import { useActionState, useState } from "react";
import { placeOrderAction } from "@/app/actions/orders";
import { ActionMessage } from "@/components/customer/ActionMessage";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult } from "@/lib/http";

export interface OrderAddressOption {
  id: string;
  label: string | null;
  line1: string;
  city: string;
  state: string;
}

export interface OrderFormProps {
  vendorId: string;
  priceLabel: string;
  addresses: OrderAddressOption[];
}

const initialState: ActionResult = { ok: true };

function addressOptionLabel(address: OrderAddressOption): string {
  const location = `${address.line1}, ${address.city}, ${address.state}`;
  return address.label ? `${address.label} — ${location}` : location;
}

export function OrderForm({ vendorId, priceLabel, addresses }: OrderFormProps) {
  const [state, formAction, pending] = useActionState(placeOrderAction, initialState);
  const [addressId, setAddressId] = useState(addresses[0]?.id ?? "");
  const selectedAddress = addresses.find((address) => address.id === addressId);
  const deliveryAddress = selectedAddress ? addressOptionLabel(selectedAddress) : "";
  const addressError = state.fieldErrors?.addressId?.[0];

  return (
    <form action={formAction} className="space-y-5" aria-busy={pending}>
      <input type="hidden" name="vendorId" value={vendorId} />
      <input type="hidden" name="addressId" value={addressId} />
      <input type="hidden" name="deliveryAddress" value={deliveryAddress} />

      <div className="rounded-xl bg-surface-sunken px-4 py-3.5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">
          Current price
        </p>
        <p className="mt-1 text-lg font-bold tabular-nums text-brand-800">
          {priceLabel} / kg
        </p>
        <p className="mt-1 text-xs leading-5 text-ink-500">
          The order total is calculated from this price on the server. Delivery is NGN 1,500.00.
        </p>
      </div>

      <Input
        id="order-quantity"
        name="quantityKg"
        label="Quantity (kg)"
        type="number"
        min="0.01"
        step="0.01"
        inputMode="decimal"
        placeholder="e.g. 12.5"
        required
        error={state.fieldErrors?.quantityKg?.[0]}
      />

      <div className="space-y-2">
        <label htmlFor="order-address" className="block text-sm font-semibold text-ink-800">
          Delivery address
          <span aria-hidden="true" className="ml-1 text-danger">
            *
          </span>
        </label>
        <select
          id="order-address"
          value={addressId}
          onChange={(event) => setAddressId(event.target.value)}
          required
          aria-invalid={addressError ? true : undefined}
          aria-describedby={addressError ? "order-address-error" : undefined}
          className="block h-12 w-full rounded-xl border border-surface-border bg-white px-4 text-sm text-ink-900 shadow-sm outline-none transition-colors hover:border-brand-300 focus:border-brand-600 focus:ring-2 focus:ring-accent-600 focus:ring-offset-2 focus:ring-offset-white disabled:cursor-not-allowed disabled:bg-surface-sunken"
        >
          {addresses.map((address) => (
            <option key={address.id} value={address.id}>
              {addressOptionLabel(address)}
            </option>
          ))}
        </select>
        {addressError ? (
          <p id="order-address-error" role="alert" className="text-xs font-medium text-danger-dark">
            {addressError}
          </p>
        ) : null}
      </div>

      <Textarea
        id="order-instructions"
        name="deliveryInstructions"
        label="Delivery instructions"
        placeholder="Landmark, gate number, or preferred drop-off point"
        maxLength={500}
        error={state.fieldErrors?.deliveryInstructions?.[0]}
      />

      <ActionMessage state={state} />

      <Button type="submit" fullWidth disabled={pending || addresses.length === 0}>
        {pending ? "Placing order…" : "Continue to payment"}
      </Button>
    </form>
  );
}
