"use client";

import { useActionState, useState } from "react";
import { updateCourierLocationAction } from "@/app/actions/delivery";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type State = Awaited<ReturnType<typeof updateCourierLocationAction>>;

const initialState: State = { ok: true };

export function CourierLocationControl({ orderId }: { orderId: string }) {
  const [state, formAction, pending] = useActionState<State, FormData>(
    updateCourierLocationAction,
    initialState,
  );
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function useMyLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setMessage("Location is unavailable on this device. Enter your coordinates manually.");
      return;
    }

    setLocating(true);
    setMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setLocating(false);
        setMessage("Location captured. Review it, then share.");
      },
      (error) => {
        setLocating(false);
        setMessage(
          error.code === 1
            ? "Location permission was denied. Enter your coordinates manually."
            : error.code === 2
              ? "Your location is unavailable right now. Enter your coordinates manually."
              : "Location capture timed out. Try again or enter your coordinates manually.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  return (
    <form action={formAction} className="space-y-4" aria-busy={pending}>
      <input type="hidden" name="orderId" value={orderId} />

      <p className="text-sm leading-6 text-ink-600">
        Share your precise location so the customer can see your courier marker on their order.
        You can capture it from your device or enter it manually.
      </p>

      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={useMyLocation}
        disabled={locating || pending}
        aria-busy={locating}
      >
        {locating ? "Capturing…" : "Use my location"}
      </Button>

      <div aria-live="polite" className="min-h-6 text-sm">
        {message ? (
          <p role="status" className="font-medium text-brand-800">
            {message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id={`courier-latitude-${orderId}`}
          name="latitude"
          label="Latitude"
          inputMode="decimal"
          step="any"
          autoComplete="off"
          placeholder="6.140000"
          value={latitude}
          onChange={(event) => setLatitude(event.target.value)}
          error={state.fieldErrors?.latitude?.[0]}
          required
        />
        <Input
          id={`courier-longitude-${orderId}`}
          name="longitude"
          label="Longitude"
          inputMode="decimal"
          step="any"
          autoComplete="off"
          placeholder="6.820000"
          value={longitude}
          onChange={(event) => setLongitude(event.target.value)}
          error={state.fieldErrors?.longitude?.[0]}
          required
        />
      </div>

      {state.message ? (
        <p
          role={state.ok ? "status" : "alert"}
          aria-live="polite"
          className="rounded-xl border border-surface-border bg-surface-sunken px-4 py-3 text-sm text-ink-700"
        >
          {state.message}
        </p>
      ) : null}

      <Button type="submit" size="sm" disabled={pending || locating} aria-busy={pending}>
        {pending ? "Sharing…" : "Share my location"}
      </Button>
    </form>
  );
}

export default CourierLocationControl;
