"use client";

import { useActionState } from "react";
import { updateVendorProfileAction } from "@/app/actions/vendor";
import { ActionFeedback } from "@/components/vendor/ActionFeedback";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

export function ProfileForm({
  businessName,
  description,
  frontageImageUrl,
  phone,
  openingHours,
  serviceAreas,
  location,
  active,
}: {
  businessName: string;
  description: string;
  frontageImageUrl: string;
  phone: string;
  openingHours: string;
  serviceAreas: string;
  location: string;
  active: boolean;
}) {
  const [state, formAction, pending] = useActionState(updateVendorProfileAction, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <Input
        id="businessName"
        name="businessName"
        label="Business name"
        autoComplete="organization"
        defaultValue={businessName}
        required
        error={state.fieldErrors?.businessName?.[0]}
      />
      <Input
        id="location"
        name="location"
        label="Operating location"
        placeholder="e.g. Main Market, Onitsha"
        defaultValue={location}
        required
        error={state.fieldErrors?.location?.[0]}
      />
      <Textarea
        id="description"
        name="description"
        label="Business description"
        rows={4}
        maxLength={1000}
        defaultValue={description}
        error={state.fieldErrors?.description?.[0]}
        helperText="Tell customers what you supply and where you operate."
      />
      <Input
        id="frontageImageUrl"
        name="frontageImageUrl"
        label="Shop frontage image URL"
        type="url"
        placeholder="https://example.com/frontage.jpg"
        defaultValue={frontageImageUrl}
        error={state.fieldErrors?.frontageImageUrl?.[0]}
        helperText="Use a clear photo of your shop frontage."
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          id="phone"
          name="phone"
          label="Business phone"
          type="tel"
          defaultValue={phone}
          error={state.fieldErrors?.phone?.[0]}
        />
        <Input
          id="openingHours"
          name="openingHours"
          label="Opening hours"
          placeholder="Mon-Sat, 8:00am-6:00pm"
          defaultValue={openingHours}
          error={state.fieldErrors?.openingHours?.[0]}
        />
      </div>
      <Input
        id="serviceAreas"
        name="serviceAreas"
        label="Service areas"
        placeholder="Onitsha Main Market, Fegge, Nkpor"
        defaultValue={serviceAreas}
        error={state.fieldErrors?.serviceAreas?.[0]}
      />

      <label className="flex items-start gap-3 rounded-xl border border-surface-border bg-surface-base px-4 py-3">
        <input
          type="checkbox"
          name="active"
          defaultChecked={active}
          className="mt-0.5 h-4 w-4 rounded border-surface-border accent-brand-700 dg-focus-ring"
        />
        <span>
          <span className="block text-sm font-semibold text-ink-800">Accept new orders</span>
          <span className="mt-0.5 block text-xs leading-5 text-ink-500">
            Turn this off temporarily if your business is unavailable.
          </span>
        </span>
      </label>

      <ActionFeedback state={state} />
      <Button type="submit" disabled={pending} aria-busy={pending}>
        {pending ? "Saving profile…" : "Save profile"}
      </Button>
    </form>
  );
}
