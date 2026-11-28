"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

type LatLng = { latitude: number; longitude: number };
type Tracking = {
  vendor: LatLng & { name: string; address?: string | null };
  courier: (LatLng & { name: string; locationUpdatedAt: string | null }) | null;
  deliveryStatus: string | null;
};

type Props = {
  reference: string;
  initialVendor: LatLng & { name: string; address?: string | null };
  initialCourier: (LatLng & { name: string; locationUpdatedAt: string | null }) | null;
};

function markerHtml(color: string, label: string) {
  return `<div style="width:36px;height:36px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 6px 16px rgba(15,23,42,.25);display:grid;place-items:center;color:#fff;font:700 12px/1 Arial,sans-serif">${label}</div>`;
}

export function LiveDeliveryMap({ reference, initialVendor, initialCourier }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const markersRef = useRef<{ user?: any; vendor?: any; courier?: any }>({});
  const routeRef = useRef<any>(null);
  const [tracking, setTracking] = useState<Tracking>({ vendor: initialVendor, courier: initialCourier, deliveryStatus: null });
  const [userPos, setUserPos] = useState<LatLng | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setLocationError("Location is unavailable in this browser.");
      return;
    }
    if (!window.isSecureContext) {
      setLocationError("Location requires HTTPS or localhost. Your live position cannot be shown on this connection.");
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserPos({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocationError(null);
      },
      (err) => {
        setLocationError(
          err.code === 1
            ? "Allow location access in your browser to show your live position on the map."
            : err.code === 2
              ? "Your location could not be determined. Check GPS/network."
              : "Location request timed out. Trying again automatically.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(reference)}/tracking`, { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (!active) return;
        setTracking({
          vendor: {
            latitude: data.vendor?.latitude ?? initialVendor.latitude,
            longitude: data.vendor?.longitude ?? initialVendor.longitude,
            name: data.vendor?.name ?? initialVendor.name,
            address: data.vendor?.address,
          },
          courier: data.courier?.latitude != null && data.courier?.longitude != null
            ? { latitude: data.courier.latitude, longitude: data.courier.longitude, name: data.courier.name, locationUpdatedAt: data.courier.locationUpdatedAt }
            : null,
          deliveryStatus: data.deliveryStatus ?? null,
        });
      } catch {
        // best-effort polling
      }
    };
    poll();
    const id = window.setInterval(poll, 10000);
    return () => { active = false; window.clearInterval(id); };
  }, [reference, initialVendor.latitude, initialVendor.longitude, initialVendor.name]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;
      const map = L.map(containerRef.current, { zoomControl: true, attributionControl: true }).setView(
        [tracking.vendor.latitude, tracking.vendor.longitude],
        14,
      );
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);
      mapRef.current = map;
      setMapReady(true);
      setTimeout(() => map.invalidateSize(), 0);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      leafletRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const points = useMemo(() => {
    const list: [number, number][] = [];
    if (userPos) list.push([userPos.latitude, userPos.longitude]);
    list.push([tracking.vendor.latitude, tracking.vendor.longitude]);
    if (tracking.courier) list.push([tracking.courier.latitude, tracking.courier.longitude]);
    return list;
  }, [tracking, userPos]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map || !mapReady) return;

    const upsert = (key: "user" | "vendor" | "courier", pos: LatLng | null, title: string, color: string, label: string) => {
      if (!pos) {
        markersRef.current[key]?.remove();
        delete markersRef.current[key];
        return;
      }
      const latLng: [number, number] = [pos.latitude, pos.longitude];
      const icon = L.divIcon({ className: "", html: markerHtml(color, label), iconSize: [36, 36], iconAnchor: [18, 18] });
      if (!markersRef.current[key]) {
        markersRef.current[key] = L.marker(latLng, { icon, title }).addTo(map);
      } else {
        markersRef.current[key].setLatLng(latLng);
        markersRef.current[key].setIcon(icon);
      }
    };

    upsert("user", userPos, "Your location", "#2563eb", "U");
    upsert("vendor", tracking.vendor, tracking.vendor.name, "#f59e0b", "V");
    upsert("courier", tracking.courier, tracking.courier?.name ?? "Courier", "#16a34a", "C");

    if (points.length > 0) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds.pad(0.2), { animate: true, maxZoom: 16 });
    }

    // Green route: user -> courier (if any) -> vendor, or user -> vendor
    const routePoints: [number, number][] = [];
    if (userPos) routePoints.push([userPos.latitude, userPos.longitude]);
    if (tracking.courier) routePoints.push([tracking.courier.latitude, tracking.courier.longitude]);
    routePoints.push([tracking.vendor.latitude, tracking.vendor.longitude]);

    if (routePoints.length >= 2) {
      if (!routeRef.current) {
        routeRef.current = L.polyline(routePoints, { color: "#16a34a", weight: 6, opacity: 0.9, lineCap: "round" }).addTo(map);
      } else {
        routeRef.current.setLatLngs(routePoints);
      }
    }
  }, [tracking, userPos, points, mapReady]);

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-surface-border bg-surface-raised shadow-sm">
        <div ref={containerRef} className="h-[360px] w-full sm:h-[440px]" aria-label="Live delivery map" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface-raised px-4 py-3 text-sm text-ink-800"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-blue-600" />You: {userPos ? "Live location active" : "Waiting for permission"}</div>
        <div className="rounded-xl border border-surface-border bg-surface-raised px-4 py-3 text-sm text-ink-800"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />Vendor: {tracking.vendor.name}</div>
        <div className="rounded-xl border border-surface-border bg-surface-raised px-4 py-3 text-sm text-ink-800"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-green-600" />Courier: {tracking.courier ? "Live on map" : "Not shared yet"}</div>
      </div>
      {locationError ? <p className="text-sm text-amber-700" role="status">{locationError}</p> : null}
      <p className="text-xs text-ink-500">Green line shows the route. Your location and courier location update automatically while this page is open.</p>
    </div>
  );
}

export default LiveDeliveryMap;