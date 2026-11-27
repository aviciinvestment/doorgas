import { Badge, type BadgeTone } from "@/components/ui/Badge";

export interface StatusBadgeProps {
  status: string;
  tone?: BadgeTone;
  className?: string;
}

const statusToneMap: Record<string, BadgeTone> = {
  verified: "success",
  approved: "success",
  active: "success",
  paid: "success",
  paymentconfirmed: "success",
  delivered: "success",
  completed: "success",
  pending: "warning",
  pendingpayment: "warning",
  awaitingvendoracceptance: "warning",
  preparing: "brand",
  readyfordelivery: "brand",
  outfordelivery: "brand",
  accepted: "brand",
  rejected: "danger",
  cancelled: "danger",
  suspended: "danger",
  failed: "danger",
  refunded: "neutral",
};

function toneForStatus(status: string): BadgeTone {
  const key = status.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return statusToneMap[key] ?? "neutral";
}

export function StatusBadge({ status, tone, className }: StatusBadgeProps) {
  return (
    <Badge
      tone={tone ?? toneForStatus(status)}
      role="status"
      dot
      className={className}
    >
      {status}
    </Badge>
  );
}

export default StatusBadge;
