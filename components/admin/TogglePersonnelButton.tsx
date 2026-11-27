"use client";

import { useActionState } from "react";
import { toggleDeliveryPersonnelAction } from "@/app/actions/admin";
import { ActionMessage } from "@/components/admin/ActionMessage";
import { Button } from "@/components/ui/Button";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

export interface TogglePersonnelButtonProps {
  personnelId: string;
  active: boolean;
  name: string;
}

export function TogglePersonnelButton({
  personnelId,
  active,
  name,
}: TogglePersonnelButtonProps) {
  const [state, formAction, pending] = useActionState(
    async (_state: State, formData: FormData) =>
      toggleDeliveryPersonnelAction(formData),
    initialState,
  );

  return (
    <div className="space-y-2">
      <form action={formAction}>
        <input type="hidden" name="personnelId" value={personnelId} />
        <input type="hidden" name="active" value={active ? "false" : "true"} />
        <Button
          type="submit"
          size="sm"
          variant={active ? "ghost" : "secondary"}
          disabled={pending}
          aria-label={`${active ? "Deactivate" : "Activate"} ${name}`}
        >
          {active ? "Deactivate" : "Activate"}
        </Button>
      </form>
      <ActionMessage state={state} />
    </div>
  );
}

export default TogglePersonnelButton;
