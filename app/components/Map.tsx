"use client";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { useEffect, useState } from "react";
import "leaflet/dist/leaflet.css";

// Fix marker icon
const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// Helper to move map
function SetView({ coords }: { coords: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(coords, 13);
  }, [coords]);
  return null;
}

type Station = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
};

export default function MapLeaflet() {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null
  );

  const [stations, setStations] = useState<Station[]>([]);
  const [route, setRoute] = useState<[number, number][]>([]);
  const [routeInfo, setRouteInfo] = useState<{
    distance: number;
    duration: number;
  } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation([pos.coords.latitude, pos.coords.longitude]),
        () => setUserLocation([9.03, 38.74])
      );
    }
  }, []);
  // Fetch stations
  useEffect(() => {
    fetch("http://127.0.0.1:8000/stations/")
      .then((res) => res.json())
      .then(setStations);
  }, []);

  // Fetch route
  const fetchRoute = async (station: Station) => {
    if (!userLocation) return;

    const [uLat, uLng] = userLocation;

    const url = `https://router.project-osrm.org/route/v1/driving/${uLng},${uLat};${station.longitude},${station.latitude}?overview=full&geometries=geojson`;

    const res = await fetch(url);
    const data = await res.json();

    const coords = data.routes[0].geometry.coordinates.map(
      ([lng, lat]: [number, number]) => [lat, lng]
    );

    setRoute(coords);
    if (!data.routes || data.routes.length === 0) {
      console.warn("No route returned from OSRM", data);
      setRoute([]);
      setRouteInfo(null);
      return;
    }

    if (!data.routes || data.routes.length === 0) {
      console.warn("No route returned from OSRM", data);
      setRoute([]);
      setRouteInfo(null);
      return;
    }

    setRouteInfo({
      distance: data.routes[0].distance / 1000, // km
      duration: data.routes[0].duration / 60, // minutes
    });
  };

  if (!userLocation) return <div>Loading map...</div>;

  return (
    <div style={{ position: "relative" }}>
      {/* 🗺 MAP */}
      <MapContainer
        center={userLocation}
        zoom={13}
        style={{ height: "100vh", width: "100%" }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Marker position={userLocation} icon={markerIcon}>
          <Popup>📍 You are here</Popup>
        </Marker>

        {stations.map((s) => (
          <Marker
            key={s.id}
            position={[s.latitude, s.longitude]}
            icon={markerIcon}
            eventHandlers={{
              click: () => fetchRoute(s),
            }}
          >
            <Popup>
              🚕 {s.name}
              <br />
              Click to route
            </Popup>
          </Marker>
        ))}

        {route.length > 0 && <Polyline positions={route} color="blue" />}
      </MapContainer>

      {/* 📦 ROUTE INFO BOX */}
      {routeInfo && (
        <div
          style={{
            position: "absolute",
            bottom: "20px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "white",
            padding: "12px 18px",
            borderRadius: "14px",
            boxShadow: "0 6px 20px rgba(0,0,0,0.15)",
            zIndex: 1000,
            fontSize: "14px",
          }}
        >
          <div>📏 {routeInfo.distance.toFixed(2)} km</div>
          <div>⏱ {Math.round(routeInfo.duration)} min</div>
        </div>
      )}
    </div>
  );
}
