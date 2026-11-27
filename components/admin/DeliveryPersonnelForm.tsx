"use client";

import { useActionState } from "react";
import { createDeliveryPersonnelAction } from "@/app/actions/admin";
import { ActionMessage } from "@/components/admin/ActionMessage";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

export function DeliveryPersonnelForm() {
  const [state, formAction, pending] = useActionState(
    createDeliveryPersonnelAction,
    initialState,
  );

  const error = (field: string) => state.fieldErrors?.[field]?.[0];

  return (
    <Card title="Add delivery personnel" description="Use an existing DELIVERY account or create one.">
      <form action={formAction} className="grid gap-4 sm:grid-cols-2">
        <Input
          id="personnel-email"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          required
          error={error("email")}
        />
        <Input
          id="personnel-name"
          name="name"
          label="Full name"
          autoComplete="name"
          error={error("name")}
        />
        <Input
          id="personnel-phone"
          name="phone"
          label="Phone number"
          type="tel"
          autoComplete="tel"
          error={error("phone")}
        />
        <Input
          id="personnel-vehicle"
          name="vehicleType"
          label="Vehicle type"
          placeholder="e.g. Van"
          error={error("vehicleType")}
        />
        <Input
          id="personnel-plate"
          name="plateNumber"
          label="Plate number"
          error={error("plateNumber")}
        />
        <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
          <Input
            id="personnel-password"
            name="password"
            label="Temporary password"
            type="password"
            autoComplete="new-password"
            helperText="Required only when creating a new user account."
            error={error("password")}
          />
          <Input
            id="personnel-confirm-password"
            name="confirmPassword"
            label="Confirm temporary password"
            type="password"
            autoComplete="new-password"
            error={error("confirmPassword")}
          />
        </div>
        <div className="sm:col-span-2 space-y-3">
          <ActionMessage state={state} />
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Add personnel"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default DeliveryPersonnelForm;
