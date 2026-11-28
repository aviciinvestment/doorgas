"use client";

import { useState } from "react";
import { findNearestVendorsAction } from "@/app/actions/location";
import LocationMap from "@/components/maps/LocationMap";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

type State = Awaited<ReturnType<typeof findNearestVendorsAction>>;
type FinderStatus = "idle" | "locating" | "searching" | "ready" | "error";

export function NearestVendorFinder() {
  const [state, setState] = useState<State | null>(null);
  const [status, setStatus] = useState<FinderStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);

  function search(latitude: number, longitude: number) {
    setStatus("searching");
    setMessage(null);

    findNearestVendorsAction({ latitude, longitude })
      .then((result) => {
        setState(result);
        if (result.ok) {
          setStatus("ready");
          setMessage(null);
        } else {
          setStatus("error");
          setMessage(result.message ?? "Unable to find nearby vendors.");
        }
      })
      .catch(() => {
        setState(null);
        setStatus("error");
        setMessage("Unable to find nearby vendors. Please try again.");
      });
  }

  function useMyLocation() {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setStatus("error");
      setMessage("Location is unavailable on this device. Use the search below instead.");
      return;
    }
    if (!window.isSecureContext) {
      setStatus("error");
      setMessage("Location requires a secure connection (HTTPS or localhost). Use the search below instead.");
      return;
    }

    setStatus("locating");
    setMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => search(position.coords.latitude, position.coords.longitude),
      (error) => {
        setStatus("error");
        setMessage(
          error.code === 1
            ? "Location permission was denied. Allow location access in your browser, then try again, or use the search below."
            : error.code === 2
              ? "Your location could not be determined. Check GPS/network, or use the search below."
              : "Location request timed out. Try again, or use the search below.",
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  const busy = status === "locating" || status === "searching";
  const vendors = state?.data ?? [];

  return (
    <section
      aria-labelledby="nearest-vendor-heading"
      className="rounded-panel border border-surface-border bg-surface-raised p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <h2 id="nearest-vendor-heading" className="text-xl font-semibold text-ink-900">
            Find the closest approved vendor
          </h2>
          <p className="max-w-2xl text-sm leading-6 text-ink-600">
            Share your location to rank verified vendors by distance. Nothing is stored from
            your device.
          </p>
        </div>
        <Button
          type="button"
          onClick={useMyLocation}
          disabled={busy}
          aria-busy={busy}
          className="shrink-0"
        >
          {busy ? "Finding vendors…" : "Use my location"}
        </Button>
      </div>

      <div aria-live="polite" className="mt-4 min-h-6 text-sm">
        {status === "locating" ? (
          <p role="status" className="font-medium text-brand-800">
            Capturing your location…
          </p>
        ) : null}
        {status === "searching" ? (
          <p role="status" className="font-medium text-brand-800">
            Ranking nearby vendors…
          </p>
        ) : null}
        {message ? (
          <p role={status === "error" ? "alert" : "status"} className="font-medium text-ink-700">
            {message}
          </p>
        ) : null}
      </div>

      {status === "ready" && vendors.length === 0 ? (
        <EmptyState
          title="No nearby vendors with map coordinates"
          description="Try the keyword and location search below to browse every approved vendor."
        />
      ) : null}

      {vendors.length > 0 ? (
        <ol className="mt-5 grid gap-5 md:grid-cols-2">
          {vendors.map((vendor, index) => (
            <li
              key={vendor.id}
              className="space-y-4 rounded-2xl border border-surface-border bg-surface-base p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                    #{index + 1} closest
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-ink-900">
                    {vendor.businessName}
                  </h3>
                  <p className="mt-1 text-sm text-ink-500">{vendor.location}</p>
                </div>
                <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold tabular-nums text-brand-800">
                  {vendor.distanceKm.toFixed(1)} km
                </p>
              </div>

              <p className="text-sm font-semibold text-ink-800">{vendor.priceLabel}</p>

              <LocationMap
                latitude={vendor.latitude}
                longitude={vendor.longitude}
                label={`${vendor.businessName} location`}
              />

              <Button href={`/customer/vendors/${vendor.id}`} variant="secondary" size="sm">
                View business
              </Button>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}

export default NearestVendorFinder;
