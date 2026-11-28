"use client";

import { useActionState, useState } from "react";
import { submitCourierKycAction } from "@/app/actions/kyc";
import { COURIER_TEXT_ALIASES } from "@/app/kyc/fields";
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

export interface CourierKycFormProps {
  status?: string | null;
  initialLatitude?: string;
  initialLongitude?: string;
  defaultVehicleType?: string;
  defaultPlateNumber?: string;
}

export function CourierKycForm({
  status,
  initialLatitude,
  initialLongitude,
  defaultVehicleType = "",
  defaultPlateNumber = "",
}: CourierKycFormProps) {
  const [state, formAction, pending] = useActionState(
    submitCourierKycAction,
    initialState,
  );
  const [values, setValues] = useState<Record<string, string>>({
    bvn: "",
    plateNumber: defaultPlateNumber,
    vehicleType: defaultVehicleType,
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
          id="courier-bvn"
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
          id="courier-plate"
          name="plateNumber"
          label="Vehicle plate number"
          placeholder="e.g. ABC 123 XY"
          required
          value={values.plateNumber}
          onChange={(event) => setValue("plateNumber", event.target.value)}
          error={state.fieldErrors?.plateNumber?.[0]}
        />
        <Input
          id="courier-vehicle-type"
          name="vehicleType"
          label="Vehicle type"
          placeholder="e.g. Motorcycle, van"
          required
          value={values.vehicleType}
          onChange={(event) => setValue("vehicleType", event.target.value)}
          error={state.fieldErrors?.vehicleType?.[0]}
        />
        <Input
          id="courier-location-description"
          name="locationDescription"
          label="Operating location description"
          placeholder="Area, route, landmark, city and state"
          required
          value={values.locationDescription}
          onChange={(event) =>
            setValue("locationDescription", event.target.value)
          }
          error={state.fieldErrors?.locationDescription?.[0]}
        />
      </div>

      <Textarea
        id="courier-details"
        name="details"
        label="Additional details"
        rows={3}
        maxLength={1000}
        placeholder="Optional information that may help the review"
        value={values.details}
        onChange={(event) => setValue("details", event.target.value)}
        error={state.fieldErrors?.details?.[0]}
      />

      {Object.entries(COURIER_TEXT_ALIASES).flatMap(([canonical, aliases]) =>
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
          id="courier-id"
          name="idDocument"
          label="National ID or voter card"
          accept={ACCEPTED_FILES}
          required
          error={state.fieldErrors?.idDocument?.[0]}
        />
        <FileField
          id="courier-address"
          name="proofOfAddress"
          label="Proof of address"
          accept={ACCEPTED_FILES}
          required
          error={state.fieldErrors?.proofOfAddress?.[0]}
        />
        <FileField
          id="courier-registration"
          name="vehicleRegistration"
          label="Vehicle registration certificate"
          accept={ACCEPTED_FILES}
          required
          error={state.fieldErrors?.vehicleRegistration?.[0]}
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

export default CourierKycForm;
