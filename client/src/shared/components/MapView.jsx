import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Peshawar city centre: where the map opens when there is no pin yet.
const PESHAWAR_CENTRE = [34.0, 71.52];
const START_ZOOM = 12;

// The red pin. A plain <div> drawn by .map-pin in theme.css, so its look and size live there.
// (Leaflet's default pin images do not load in a Vite build, and its colour is blue.)
const pinIcon = L.divIcon({ className: 'map-pin-anchor', html: '<span class="map-pin"></span>', iconSize: null });

// Clicking the map reports where.
function ClickToPick({ onPick }) {
  useMapEvents({
    click: (event) => onPick({ lat: event.latlng.lat, lng: event.latlng.lng }),
  });
  return null;
}

// If the pin moves off-screen (e.g. lat/lng typed by hand), slide the map to it.
function KeepPinInView({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position && !map.getBounds().contains(position)) map.panTo(position);
  }, [map, position]);
  return null;
}

// Leaflet measures its box once, when it starts. Inside a pop-up that box can still be 0×0
// (not shown yet), which leaves grey tiles. So: measure again whenever the box changes size.
function FitToBox() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

// A map with an optional pin.
// position = { lat, lng } or null (no pin yet).
// onPick = optional. When given, clicking the map or dragging the pin calls onPick({ lat, lng }).
//          When left out, the map only shows the pin.
export default function MapView({ position, onPick, label = 'Map' }) {
  const centre = position ? [position.lat, position.lng] : PESHAWAR_CENTRE;

  return (
    <MapContainer center={centre} zoom={START_ZOOM} className="map-view" aria-label={label}>
      {/* Map pictures from OpenStreetMap. Their licence asks us to show this credit. */}
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <FitToBox />
      {onPick && <ClickToPick onPick={onPick} />}
      {position && (
        <>
          <Marker
            position={[position.lat, position.lng]}
            icon={pinIcon}
            draggable={Boolean(onPick)}
            eventHandlers={{
              dragend: (event) => {
                const { lat, lng } = event.target.getLatLng();
                onPick({ lat, lng });
              },
            }}
          />
          <KeepPinInView position={[position.lat, position.lng]} />
        </>
      )}
    </MapContainer>
  );
}
