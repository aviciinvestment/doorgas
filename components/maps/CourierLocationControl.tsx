"use client";

import { useActionState, useEffect, useRef, useState } from "react";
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
  const [live, setLive] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastSentRef = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

  function stopLive() {
    if (watchIdRef.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = null;
    setLive(false);
  }

  useEffect(() => () => stopLive(), []);

  async function pushLocation(lat: number, lng: number) {
    const now = Date.now();
    if (now - lastSentRef.current < 15000) return; // throttle
    lastSentRef.current = now;
    const fd = new FormData();
    fd.set("orderId", orderId);
    fd.set("latitude", lat.toFixed(6));
    fd.set("longitude", lng.toFixed(6));
    try {
      await updateCourierLocationAction(initialState, fd);
    } catch {
      // best effort; manual share still works
    }
  }

  function useMyLocation() {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setMessage("Location is unavailable on this device. Enter your coordinates manually.");
      return;
    }
    if (!window.isSecureContext) {
      setMessage("Location requires a secure connection (HTTPS or localhost). Enter coordinates manually.");
      return;
    }

    setLocating(true);
    setMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        setLatitude(lat);
        setLongitude(lng);
        setLocating(false);
        setMessage("Location captured. Review it, then share.");
      },
      (error) => {
        setLocating(false);
        setMessage(
          error.code === 1
            ? "Location permission was denied. Allow location access in your browser, then try again, or enter coordinates manually."
            : error.code === 2
              ? "Your location could not be determined. Check GPS/network, or enter coordinates manually."
              : "Location request timed out. Try again, or enter coordinates manually.",
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  function toggleLiveMap() {
    if (live) {
      stopLive();
      setMessage("Live map sharing turned off.");
      return;
    }
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setMessage("Location is unavailable on this device.");
      return;
    }
    if (!window.isSecureContext) {
      setMessage("Location requires a secure connection (HTTPS or localhost).");
      return;
    }
    setMessage("Turning on live map… allow location access if prompted.");
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(lat.toFixed(6));
        setLongitude(lng.toFixed(6));
        setLive(true);
        setMessage("Live map is ON. Your location is being shared with the customer and vendor.");
        void pushLocation(lat, lng);
      },
      (error) => {
        stopLive();
        setMessage(
          error.code === 1
            ? "Location permission denied. Allow location access to turn on live map."
            : "Could not get your location. Check GPS/network and try again.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
    watchIdRef.current = id;
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-4" aria-busy={pending}>
      <input type="hidden" name="orderId" value={orderId} />

      <p className="text-sm leading-6 text-ink-600">
        Turn on live map to continuously share your location while delivering. The customer and vendor can track you on the order map.
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={live ? "primary" : "secondary"} size="sm" onClick={toggleLiveMap}>
          {live ? "Turn off live map" : "Turn on live map"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={useMyLocation}
          disabled={locating || pending}
          aria-busy={locating}
        >
          {locating ? "Capturing…" : "Get coordinates"}
        </Button>
      </div>

      <div aria-live="polite" className="min-h-6 text-sm">
        {message ? <p role="status" className="font-medium text-brand-800">{message}</p> : null}
        {live ? <p className="text-xs text-ink-500">Live sharing active - updates every ~15s while this page is open.</p> : null}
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
        {pending ? "Sharing…" : "Share my location now"}
      </Button>
    </form>
  );
}

export default CourierLocationControl;
