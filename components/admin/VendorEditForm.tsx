"use client";

import { useActionState } from "react";
import { updateVendorProfileAdminAction } from "@/app/actions/admin";
import { ActionMessage } from "@/components/admin/ActionMessage";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

export interface VendorEditFormProps {
  vendorId: string;
  businessName: string;
  description: string;
  frontageImageUrl: string;
  phone: string;
  openingHours: string;
  serviceAreas: string;
  location: string;
  pricePerKg: string;
  status: string;
  active: boolean;
}

export function VendorEditForm(props: VendorEditFormProps) {
  const [state, formAction, pending] = useActionState(
    updateVendorProfileAdminAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="vendorId" value={props.vendorId} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          id="admin-businessName"
          name="businessName"
          label="Business name"
          defaultValue={props.businessName}
          required
          error={state.fieldErrors?.businessName?.[0]}
        />
        <Input
          id="admin-location"
          name="location"
          label="Operating location"
          defaultValue={props.location}
          required
          error={state.fieldErrors?.location?.[0]}
        />
      </div>
      <Textarea
        id="admin-description"
        name="description"
        label="Business description"
        rows={4}
        maxLength={1000}
        defaultValue={props.description}
        error={state.fieldErrors?.description?.[0]}
      />
      <Input
        id="admin-frontageImageUrl"
        name="frontageImageUrl"
        label="Shop frontage image URL"
        type="url"
        defaultValue={props.frontageImageUrl}
        error={state.fieldErrors?.frontageImageUrl?.[0]}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          id="admin-phone"
          name="phone"
          label="Business phone"
          type="tel"
          defaultValue={props.phone}
          error={state.fieldErrors?.phone?.[0]}
        />
        <Input
          id="admin-openingHours"
          name="openingHours"
          label="Opening hours"
          defaultValue={props.openingHours}
          error={state.fieldErrors?.openingHours?.[0]}
        />
      </div>
      <Input
        id="admin-serviceAreas"
        name="serviceAreas"
        label="Service areas"
        defaultValue={props.serviceAreas}
        error={state.fieldErrors?.serviceAreas?.[0]}
      />
      <div className="grid gap-5 sm:grid-cols-3">
        <Input
          id="admin-pricePerKg"
          name="pricePerKg"
          label="Price per kg"
          type="number"
          min="0"
          step="0.01"
          defaultValue={props.pricePerKg}
          error={state.fieldErrors?.pricePerKg?.[0]}
        />
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Status</span>
          <select
            name="status"
            defaultValue={props.status}
            className="h-11 w-full rounded-xl border border-surface-border bg-white px-3 text-sm text-ink-900 dg-focus-ring"
          >
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-800">Availability</span>
          <select
            name="active"
            defaultValue={props.active ? "true" : "false"}
            className="h-11 w-full rounded-xl border border-surface-border bg-white px-3 text-sm text-ink-900 dg-focus-ring"
          >
            <option value="true">Accepting orders</option>
            <option value="false">Orders paused</option>
          </select>
        </label>
      </div>
      <ActionMessage state={state} />
      <Button type="submit" disabled={pending} aria-busy={pending}>
        {pending ? "Saving changes…" : "Save vendor profile"}
      </Button>
    </form>
  );
}

export default VendorEditForm;
