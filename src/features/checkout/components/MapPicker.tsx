"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker, LeafletMouseEvent } from "leaflet";

const DEFAULT_CENTER: [number, number] = [21.0285, 105.8542];

type MapPickerProps = {
  lat: number | null;
  lng: number | null;
  onPick: (lat: number, lng: number) => void;
  className?: string;
};

/** Interactive map: click or drag pin to set coords. Leaflet loads client-only. */
export function MapPicker({ lat, lng, onPick, className = "" }: MapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const latLngRef = useRef({ lat, lng });
  latLngRef.current = { lat, lng };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;
    let resizeTimer = 0;

    void (async () => {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !containerRef.current || mapRef.current) return;

      leafletRef.current = L;
      const { lat: curLat, lng: curLng } = latLngRef.current;
      const hasPoint = curLat != null && curLng != null;
      const center: [number, number] = hasPoint
        ? [curLat, curLng]
        : DEFAULT_CENTER;

      const pinIcon = () =>
        L.divIcon({
          className: "order-map-pin",
          html: `<span style="
      display:block;width:18px;height:18px;border-radius:50% 50% 50% 0;
      background:#db2777;border:2px solid #fff;transform:rotate(-45deg);
      box-shadow:0 1px 4px rgba(0,0,0,.35);
    "></span>`,
          iconSize: [18, 18],
          iconAnchor: [9, 18],
        });

      const map = L.map(containerRef.current, {
        center,
        zoom: hasPoint ? 16 : 12,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      const placeMarker = (nextLat: number, nextLng: number) => {
        if (markerRef.current) {
          markerRef.current.setLatLng([nextLat, nextLng]);
        } else {
          markerRef.current = L.marker([nextLat, nextLng], {
            icon: pinIcon(),
            draggable: true,
          }).addTo(map);
          markerRef.current.on("dragend", () => {
            const p = markerRef.current?.getLatLng();
            if (p) onPickRef.current(p.lat, p.lng);
          });
        }
      };

      if (hasPoint) placeMarker(curLat, curLng);

      map.on("click", (e: LeafletMouseEvent) => {
        placeMarker(e.latlng.lat, e.latlng.lng);
        onPickRef.current(e.latlng.lat, e.latlng.lng);
      });

      mapRef.current = map;
      resizeTimer = window.setTimeout(() => map.invalidateSize(), 120);
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(resizeTimer);
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      leafletRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || lat == null || lng == null) return;

    if (markerRef.current) {
      const cur = markerRef.current.getLatLng();
      if (Math.abs(cur.lat - lat) > 1e-7 || Math.abs(cur.lng - lng) > 1e-7) {
        markerRef.current.setLatLng([lat, lng]);
        map.panTo([lat, lng]);
      }
      return;
    }

    markerRef.current = L.marker([lat, lng], {
      icon: L.divIcon({
        className: "order-map-pin",
        html: `<span style="
      display:block;width:18px;height:18px;border-radius:50% 50% 50% 0;
      background:#db2777;border:2px solid #fff;transform:rotate(-45deg);
      box-shadow:0 1px 4px rgba(0,0,0,.35);
    "></span>`,
        iconSize: [18, 18],
        iconAnchor: [9, 18],
      }),
      draggable: true,
    }).addTo(map);
    markerRef.current.on("dragend", () => {
      const p = markerRef.current?.getLatLng();
      if (p) onPickRef.current(p.lat, p.lng);
    });
    map.setView([lat, lng], Math.max(map.getZoom(), 15));
  }, [lat, lng]);

  return (
    <div
      ref={containerRef}
      className={`h-80 w-full overflow-hidden rounded-xl [&_.leaflet-container]:h-full [&_.leaflet-container]:w-full [&_.leaflet-container]:cursor-grab [&_.leaflet-dragging]:cursor-grabbing ${className}`}
    />
  );
}
