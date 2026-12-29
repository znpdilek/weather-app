import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { RiskLevel } from "@/lib/trip";

export interface MapStop {
  lat: number;
  lon: number;
  level: RiskLevel;
  label: string;
}

interface RouteMapProps {
  line: Array<[number, number]>;
  stops: MapStop[];
}

const LEVEL_COLORS: Record<RiskLevel, string> = { 0: "#059669", 1: "#d97706", 2: "#dc2626" };

function FitRoute({ line }: { line: RouteMapProps["line"] }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(line, { padding: [24, 24] });
  }, [map, line]);
  return null;
}

export default function RouteMap({ line, stops }: RouteMapProps) {
  return (
    <MapContainer
      center={line[0]}
      zoom={6}
      scrollWheelZoom={false}
      // Kendi katman sırası olsun; arama önerileri haritanın üstünde kalsın.
      className="isolate z-0 h-72 w-full rounded-lg"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitRoute line={line} />
      <Polyline positions={line} pathOptions={{ color: "#1d4ed8", weight: 4 }} />
      {stops.map((stop, i) => (
        <CircleMarker
          key={`${i}-${stop.level}`}
          center={[stop.lat, stop.lon]}
          radius={stop.level === 0 ? 6 : 8}
          pathOptions={{ color: "#ffffff", weight: 2, fillColor: LEVEL_COLORS[stop.level], fillOpacity: 1 }}
        >
          <Tooltip>{stop.label}</Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
