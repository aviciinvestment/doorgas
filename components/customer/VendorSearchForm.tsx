"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export interface VendorSearchFormProps {
  q?: string;
  location?: string;
}

export function VendorSearchForm({ q = "", location = "" }: VendorSearchFormProps) {
  return (
    <form
      action="/customer/vendors"
      method="get"
      className="grid gap-4 rounded-panel border border-surface-border bg-surface-raised p-5 shadow-card sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-6"
    >
      <Input
        id="vendor-search-q"
        name="q"
        label="Search vendors"
        defaultValue={q}
        placeholder="Business name or keyword"
        autoComplete="off"
      />
      <Input
        id="vendor-search-location"
        name="location"
        label="Location"
        defaultValue={location}
        placeholder="e.g. Onitsha Main Market"
        autoComplete="off"
      />
      <div className="flex flex-wrap items-center gap-3 sm:pb-0.5">
        <Button type="submit" size="md">
          Search
        </Button>
        <Link
          href="/customer/vendors"
          className="rounded-lg px-2 py-2 text-sm font-semibold text-brand-700 underline-offset-4 hover:underline dg-focus-ring"
        >
          Clear
        </Link>
      </div>
    </form>
  );
}
