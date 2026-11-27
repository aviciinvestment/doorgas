import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";

export interface AdminStatCardProps {
  label: string;
  value: ReactNode;
  detail?: string;
}

export function AdminStatCard({ label, value, detail }: AdminStatCardProps) {
  return (
    <Card className="h-full">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-500">
        {label}
      </p>
      <p className="mt-3 text-3xl font-bold tracking-tight text-ink-950">{value}</p>
      {detail ? <p className="mt-2 text-sm text-ink-500">{detail}</p> : null}
    </Card>
  );
}

export default AdminStatCard;
