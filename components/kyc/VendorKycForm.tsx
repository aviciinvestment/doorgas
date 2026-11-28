"use client";

import { useActionState, useState } from "react";
import { submitVendorKycAction } from "@/app/actions/kyc";
import { VENDOR_TEXT_ALIASES } from "@/app/kyc/fields";
import { ActionFeedback } from "@/components/vendor/ActionFeedback";
import { Button } from "@/components/ui/Button";
import { FileField } from "@/components/kyc/FileField";
import { GpsCapture } from "@/components/kyc/GpsCapture";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

const ACCEPTED_FILES = "application/pdf,image/jpeg,image/png,image/webp";

export interface VendorKycFormProps {
  status?: string | null;
  initialLatitude?: string;
  initialLongitude?: string;
  defaultBusinessName?: string;
}

export function VendorKycForm({
  status,
  initialLatitude,
  initialLongitude,
  defaultBusinessName = "",
}: VendorKycFormProps) {
  const [state, formAction, pending] = useActionState(
    submitVendorKycAction,
    initialState,
  );
  const [values, setValues] = useState<Record<string, string>>({
    businessName: defaultBusinessName,
    businessType: "",
    bvn: "",
    locationDescription: "",
    details: "",
  });

  const setValue = (field: string, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  return (
    <form action={formAction} encType="multipart/form-data" className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="vendor-business-name"
          name="businessName"
          label="Registered business name"
          placeholder="Business name"
          required
          value={values.businessName}
          onChange={(event) => setValue("businessName", event.target.value)}
          error={state.fieldErrors?.businessName?.[0]}
        />
        <Input
          id="vendor-business-type"
          name="businessType"
          label="Business type"
          placeholder="e.g. Retail gas outlet"
          value={values.businessType}
          onChange={(event) => setValue("businessType", event.target.value)}
          error={state.fieldErrors?.businessType?.[0]}
        />
        <Input
          id="vendor-bvn"
          name="bvn"
          label="Bank verification number"
          inputMode="numeric"
          pattern="[0-9]{11}"
          maxLength={11}
          autoComplete="off"
          placeholder="11 digits"
          required
          value={values.bvn}
          onChange={(event) => setValue("bvn", event.target.value)}
          error={state.fieldErrors?.bvn?.[0]}
          helperText="Enter your 11-digit BVN as text. Do not upload it as a file."
        />
        <Input
          id="vendor-location-description"
          name="locationDescription"
          label="Business location description"
          placeholder="Market, street, landmark, city and state"
          required
          value={values.locationDescription}
          onChange={(event) =>
            setValue("locationDescription", event.target.value)
          }
          error={state.fieldErrors?.locationDescription?.[0]}
        />
      </div>

      <Textarea
        id="vendor-details"
        name="details"
        label="Additional details"
        rows={3}
        maxLength={1000}
        placeholder="Optional information that may help the review"
        value={values.details}
        onChange={(event) => setValue("details", event.target.value)}
        error={state.fieldErrors?.details?.[0]}
      />

      {Object.entries(VENDOR_TEXT_ALIASES).flatMap(([canonical, aliases]) =>
        aliases.map((alias) => (
          <input
            key={alias}
            type="hidden"
            name={alias}
            value={values[canonical] ?? ""}
          />
        )),
      )}

      <GpsCapture
        latitudeError={state.fieldErrors?.latitude?.[0]}
        longitudeError={state.fieldErrors?.longitude?.[0]}
        initialLatitude={initialLatitude}
        initialLongitude={initialLongitude}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FileField
          id="vendor-cac"
          name="cacDocument"
          label="CAC registration certificate"
          accept={ACCEPTED_FILES}
          required
          error={state.fieldErrors?.cacDocument?.[0]}
        />
        <FileField
          id="vendor-land"
          name="landCertificate"
          label="Land or shop title document"
          accept={ACCEPTED_FILES}
          required
          error={state.fieldErrors?.landCertificate?.[0]}
        />
      </div>

      <ActionFeedback state={state} />

      <Button type="submit" disabled={pending} aria-busy={pending}>
        {pending
          ? "Submitting…"
          : status === "PENDING"
            ? "Resubmit KYC"
            : status === "REJECTED"
              ? "Submit corrected KYC"
              : "Submit KYC"}
      </Button>
    </form>
  );
}

export default VendorKycForm;
