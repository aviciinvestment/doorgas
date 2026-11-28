"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export interface GpsCaptureProps {
  latitudeError?: string;
  longitudeError?: string;
  initialLatitude?: string;
  initialLongitude?: string;
}

type CaptureStatus = "idle" | "capturing" | "captured" | "error";

export function GpsCapture({
  latitudeError,
  longitudeError,
  initialLatitude = "",
  initialLongitude = "",
}: GpsCaptureProps) {
  const [latitude, setLatitude] = useState(initialLatitude);
  const [longitude, setLongitude] = useState(initialLongitude);
  const [status, setStatus] = useState<CaptureStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const activeRef = useRef(false);

  const capture = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("error");
      setMessage("Location is unavailable on this device. Enter your coordinates manually.");
      return;
    }

    activeRef.current = true;
    setStatus("capturing");
    setMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!activeRef.current) return;
        const nextLatitude = position.coords.latitude.toFixed(6);
        const nextLongitude = position.coords.longitude.toFixed(6);
        setLatitude(nextLatitude);
        setLongitude(nextLongitude);
        setStatus("captured");
        setMessage(null);
      },
      (error) => {
        if (!activeRef.current) return;
        setStatus("error");
        setMessage(
          error.code === 1
            ? "Location permission was denied. Enter your coordinates manually."
            : "Could not capture your location. Enter your coordinates manually.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }, []);

  useEffect(() => {
    capture();
    return () => {
      activeRef.current = false;
    };
  }, [capture]);

  return (
    <fieldset className="space-y-4 rounded-2xl border border-surface-border bg-surface-base p-4 sm:p-5">
      <legend className="px-1 text-sm font-semibold text-ink-900">
        Business location
      </legend>

      <input type="hidden" name="latitude" value={latitude} />
      <input type="hidden" name="longitude" value={longitude} />
      <input type="hidden" name="lat" value={latitude} />
      <input type="hidden" name="lng" value={longitude} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-6 text-ink-600">
          We use your precise location to verify where you operate. You can enter
          coordinates manually if location access is unavailable.
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={capture}
          disabled={status === "capturing"}
          aria-busy={status === "capturing"}
          className="shrink-0"
        >
          {status === "captured" ? "Refresh location" : "Use my location"}
        </Button>
      </div>

      <div aria-live="polite" className="min-h-6 text-sm">
        {status === "capturing" ? (
          <p role="status" className="font-medium text-brand-800">
            Capturing precise location...
          </p>
        ) : null}
        {status === "captured" && !message ? (
          <p className="font-medium text-success-dark">Location captured.</p>
        ) : null}
        {message ? (
          <p role="alert" className="font-medium text-danger-dark">
            {message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="manual-latitude"
          label="Latitude"
          inputMode="decimal"
          autoComplete="off"
          placeholder="e.g. 6.123456"
          value={latitude}
          onChange={(event) => {
            setLatitude(event.target.value);
            setStatus("idle");
          }}
          error={latitudeError}
          helperText="Manual fallback: enter a value between -90 and 90."
        />
        <Input
          id="manual-longitude"
          label="Longitude"
          inputMode="decimal"
          autoComplete="off"
          placeholder="e.g. 6.789012"
          value={longitude}
          onChange={(event) => {
            setLongitude(event.target.value);
            setStatus("idle");
          }}
          error={longitudeError}
          helperText="Manual fallback: enter a value between -180 and 180."
        />
      </div>
    </fieldset>
  );
}

export default GpsCapture;
