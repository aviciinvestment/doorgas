"use client";

import { useActionState } from "react";
import { updateComplaintAction } from "@/app/actions/admin";
import { ActionMessage } from "@/components/admin/ActionMessage";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult } from "@/lib/http";

type State = ActionResult;

const initialState: State = { ok: true };

export interface ComplaintFormProps {
  complaintId: string;
  status: "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED";
  resolution: string | null;
  subject: string;
}

export function ComplaintForm({
  complaintId,
  status,
  resolution,
  subject,
}: ComplaintFormProps) {
  const [state, formAction, pending] = useActionState(
    updateComplaintAction,
    initialState,
  );

  return (
    <form action={formAction} className="min-w-[20rem] space-y-3">
      <input type="hidden" name="complaintId" value={complaintId} />
      <label className="sr-only" htmlFor={`complaint-status-${complaintId}`}>
        Status for {subject}
      </label>
      <select
        id={`complaint-status-${complaintId}`}
        name="status"
        defaultValue={status}
        className="h-10 w-full rounded-xl border border-surface-border bg-white px-3 text-sm text-ink-900 dg-focus-ring"
      >
        <option value="OPEN">Open</option>
        <option value="IN_REVIEW">In review</option>
        <option value="RESOLVED">Resolved</option>
        <option value="REJECTED">Rejected</option>
      </select>
      <Textarea
        id={`complaint-notes-${complaintId}`}
        name="notes"
        label="Admin notes"
        defaultValue={resolution ?? ""}
        maxLength={2000}
        placeholder="Decision and outcome notes"
        helperText="Required when resolving or rejecting."
      />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Saving…" : "Update complaint"}
      </Button>
      <ActionMessage state={state} />
    </form>
  );
}

export default ComplaintForm;
