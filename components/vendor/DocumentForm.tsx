"use client";

import { useActionState } from "react";
import { addVendorDocumentAction } from "@/app/actions/vendor";
import { ActionFeedback } from "@/components/vendor/ActionFeedback";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

export function DocumentForm() {
  const [state, formAction, pending] = useActionState(addVendorDocumentAction, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <Input
        id="documentType"
        name="type"
        label="Document type"
        placeholder="e.g. Business registration"
        required
        error={state.fieldErrors?.type?.[0]}
      />
      <Input
        id="documentUrl"
        name="url"
        type="url"
        label="Document URL"
        placeholder="https://..."
        required
        error={state.fieldErrors?.url?.[0]}
        helperText="Use a secure link that the verification team can open."
      />
      <ActionFeedback state={state} />
      <Button type="submit" variant="secondary" disabled={pending} aria-busy={pending}>
        {pending ? "Adding document…" : "Add document"}
      </Button>
    </form>
  );
}
