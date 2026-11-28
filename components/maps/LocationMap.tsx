import { EmptyState } from "@/components/ui/EmptyState";

export interface LocationMapProps {
  latitude?: number | string | null;
  longitude?: number | string | null;
  label?: string;
  className?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

function toCoordinate(value: number | string | null | undefined): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (trimmed === "") return null;

  const number = Number(trimmed);
  return Number.isFinite(number) ? number : null;
}

export function LocationMap({
  latitude,
  longitude,
  label = "Location",
  className = "",
  emptyTitle = "Location not available yet",
  emptyDescription = "A precise location has not been shared for this view.",
}: LocationMapProps) {
  const lat = toCoordinate(latitude);
  const lng = toCoordinate(longitude);

  if (
    lat === null ||
    lng === null ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        className={className}
      />
    );
  }

  const span = 0.01;
  const bbox = [lng - span, lat - span, lng + span, lat + span].join(",");
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(`${lat},${lng}`)}`;
  const mapsUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`;

  return (
    <div className={["space-y-3", className].filter(Boolean).join(" ")}>
      <iframe
        title={`Map showing ${label}`}
        src={embedUrl}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="h-64 w-full rounded-2xl border border-surface-border bg-surface-sunken sm:h-72"
      />
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand-200 bg-white px-5 text-sm font-semibold text-brand-800 shadow-sm transition-colors hover:border-brand-400 hover:bg-brand-50 dg-focus-ring"
      >
        Open in maps
      </a>
    </div>
  );
}

export default LocationMap;
