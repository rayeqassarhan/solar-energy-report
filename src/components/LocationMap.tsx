import { useEffect, useRef } from 'react';
import type { Map as LeafletMap, CircleMarker } from 'leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

type LocationMapProps = {
  latitude: number;
  longitude: number;
  onChange: (latitude: number, longitude: number) => void;
  ariaLabel?: string;
};

function LocationMap({ latitude, longitude, onChange, ariaLabel = 'Map to pick solar panel coordinates' }: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<CircleMarker | null>(null);
  const initialCoordinatesRef = useRef({ latitude, longitude });
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const initialCoordinates = initialCoordinatesRef.current;
    const map = L.map(containerRef.current, { zoomControl: true, attributionControl: true }).setView([initialCoordinates.latitude, initialCoordinates.longitude], 8);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.circleMarker([initialCoordinates.latitude, initialCoordinates.longitude], {
      radius: 9,
      color: '#ffffff',
      weight: 3,
      fillColor: '#0d83c7',
      fillOpacity: 1,
    }).addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      onChangeRef.current(Number(event.latlng.lat.toFixed(6)), Number(event.latlng.lng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) {
      return;
    }
    markerRef.current.setLatLng([latitude, longitude]);
    mapRef.current.setView([latitude, longitude]);
  }, [latitude, longitude]);

  return <div className="location-map" ref={containerRef} aria-label={ariaLabel} />;
}

export default LocationMap;
