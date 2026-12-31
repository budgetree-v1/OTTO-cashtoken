import { useEffect, useMemo, useRef } from "react";
import {
  INDIA_BOUNDS,
  INDIA_CENTER,
  toScanMapPoints,
  type ScanMapPoint,
} from "../utils/india-city-coords";

type LeafletMap = {
  setView: (c: [number, number], z: number, opts?: Record<string, unknown>) => LeafletMap;
  fitBounds: (b: [[number, number], [number, number]], opts?: Record<string, unknown>) => LeafletMap;
  setMaxBounds: (b: [[number, number], [number, number]]) => LeafletMap;
  setMinZoom: (z: number) => LeafletMap;
  remove: () => void;
  attributionControl: { setPrefix: (prefix: string | false) => void };
};

type LeafletCircleMarker = {
  addTo: (m: LeafletMap) => LeafletCircleMarker;
  on: (event: "click", handler: () => void) => LeafletCircleMarker;
  bindTooltip: (html: string, opts?: Record<string, unknown>) => LeafletCircleMarker;
  remove: () => void;
};

type LeafletApi = {
  map: (el: HTMLElement, opts?: Record<string, unknown>) => LeafletMap;
  tileLayer: (url: string, opts: { attribution: string }) => { addTo: (m: LeafletMap) => unknown };
  circleMarker: (
    latlng: [number, number],
    opts?: Record<string, unknown>
  ) => LeafletCircleMarker;
};

const getLeaflet = (): LeafletApi | undefined =>
  (window as unknown as { L?: LeafletApi }).L;

type IndiaScanMapProps = {
  cities: { location: string; scans: number; lat?: number; lon?: number }[];
  loading?: boolean;
  height?: string;
  /** What is counted, plural */
  noun?: string;
  onSelect?: (city: string) => void;
};

export default function IndiaScanMap({
  cities,
  loading = false,
  height = "256px",
  noun = "scans",
  onSelect,
}: IndiaScanMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<LeafletCircleMarker[]>([]);

  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  const points = useMemo(() => toScanMapPoints(cities), [cities]);
  const maxScans = useMemo(
    () => Math.max(...points.map((p) => p.scans), 1),
    [points]
  );

  useEffect(() => {
    const L = getLeaflet();
    if (!L || !containerRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
    })
      .setView(INDIA_CENTER, 5)
      .setMaxBounds(INDIA_BOUNDS)
      .setMinZoom(4);

    // Leaflet's own logo is optional. OpenStreetMap's licence requires its credit.
    map.attributionControl.setPrefix(false);
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const L = getLeaflet();
    if (!map || !L) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (points.length === 0) {
      map.setView(INDIA_CENTER, 5, { animate: false });
      return;
    }

    points.forEach((point: ScanMapPoint) => {
      const radius = 6 + (point.scans / maxScans) * 14;
      const marker = L.circleMarker([point.lat, point.lng], {
        radius,
        fillColor: "#059669",
        color: "#064e3b",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.82,
      })
        .bindTooltip(
          `<strong>${point.location}</strong><br/>${point.scans.toLocaleString("en-IN")} ${noun}`,
          { direction: "top", offset: [0, -4] }
        )
        .on("click", () => selectRef.current?.(point.location))
        .addTo(map);

      markersRef.current.push(marker);
    });

    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 7, { animate: false });
      return;
    }

    // Leaflet fails if the page is left while it is still moving the map
    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    map.fitBounds(
      [
        [Math.min(...lats) - 0.8, Math.min(...lngs) - 0.8],
        [Math.max(...lats) + 0.8, Math.max(...lngs) + 0.8],
      ],
      { padding: [24, 24], maxZoom: 6, animate: false }
    );
  }, [points, maxScans, noun]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-[#e5ebe8]">
      <div ref={containerRef} style={{ height, width: "100%" }} />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-[500]">
          <div className="flex items-center gap-2 text-sm text-[#065f46]">
            <div className="w-4 h-4 border-2 border-emerald-200 border-t-[#064e3b] rounded-full animate-spin" />
            Loading map...
          </div>
        </div>
      )}
      {!loading && points.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70 z-[500] pointer-events-none">
          <p className="text-sm text-gray-400">No mappable scan locations yet</p>
        </div>
      )}
    </div>
  );
}
