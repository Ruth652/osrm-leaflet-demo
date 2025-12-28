"use client";

import dynamic from "next/dynamic";

// Disable SSR for Leaflet component
const MapLeaflet = dynamic(() => import("../components/Map"), {
  ssr: false,
});

export default function MapPage() {
  return <MapLeaflet />;
}
