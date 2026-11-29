"use client";
import { useEffect, useRef } from "react";
import { OFFICE_COORDINATES as OFFICE, officeDirectionsUrl } from "../../lib/contactLinks";

export default function ContactMap({ height = 420 }: { height?: number }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current) return;
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !mapRef.current) return;

      const container = mapRef.current as any;
      if (container._leaflet_id) {
        try { (L as any).map(container).remove(); } catch (_) {}
        container._leaflet_id = null;
      }

      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(mapRef.current, {
        center: OFFICE,
        zoom: 15,
        zoomControl: false,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors',
      }).addTo(map);

      L.control.zoom({ position: "topleft" }).addTo(map);

      // Main office marker (house icon)
      const houseIcon = L.divIcon({
        className: "",
        html: `<div style="background:#c49a6c;width:42px;height:42px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 6px 16px rgba(0,0,0,0.3)"><span style="transform:rotate(45deg);font-size:16px">🏠</span></div>`,
        iconAnchor: [21, 42],
        popupAnchor: [0, -38],
      });

      L.marker(OFFICE, { icon: houseIcon })
        .addTo(map)
        .bindPopup("<b>Archipelago Real Estate</b><br>Mlandege, Zanzibar Urban/West")
        .openPopup();

      mapInstanceRef.current = map;
    });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="ct-map">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <div ref={mapRef} style={{ width: "100%", height }} aria-label="Map showing our office in Mlandege, Zanzibar" />
      <a className="ct-map__directions h-btn h-btn--primary h-btn--sm" href={officeDirectionsUrl} target="_blank" rel="noreferrer">
        Get directions
      </a>
    </div>
  );
}
