import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, Polyline, useMapEvents, Tooltip, ZoomControl } from 'react-leaflet';
import * as L from 'leaflet';
import 'leaflet-routing-machine';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import { GridNode, UserLocation, LiveAlert, AppWeather } from '../types';
import { CHENNAI_CENTER, FLOOD_SENSITIVE_NODES } from '../constants';
import { METRO_STATIONS, METRO_LINES } from '../transit_data';
import { getNearestLocation, getDistance } from '../utils/geo';
import { Navigation, Zap, AlertTriangle, ShieldAlert, Droplets, Ban, Construction, Train } from 'lucide-react';

// Fix Leaflet icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DestIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

const UserIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

const NodeIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-grey.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [20, 32],
    iconAnchor: [10, 32]
});

const AlertIcons: Record<string, L.DivIcon> = {
  accident: L.divIcon({ html: '<div class="bg-red-600 rounded-full p-1.5 border-2 border-white shadow-xl flex items-center justify-center animate-bounce"><svg viewBox="0 0 24 24" width="14" height="14" stroke="white" stroke-width="3" fill="none"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m12 8 4 4"/><path d="m16 8-4 4"/></svg></div>', className: '', iconSize: [28, 28], iconAnchor: [14, 14] }),
  roadblock: L.divIcon({ html: '<div class="bg-orange-600 rounded-full p-1.5 border-2 border-white shadow-xl flex items-center justify-center animate-bounce"><svg viewBox="0 0 24 24" width="14" height="14" stroke="white" stroke-width="3" fill="none"><path d="M4 20h16"/><path d="M7 16h10"/><path d="M10 12h4"/><path d="M12 4v8"/><path d="M9 4h6"/></svg></div>', className: '', iconSize: [28, 28], iconAnchor: [14, 14] }),
  waterlogging: L.divIcon({ html: '<div class="bg-blue-600 rounded-full p-1.5 border-2 border-white shadow-xl flex items-center justify-center animate-bounce"><svg viewBox="0 0 24 24" width="14" height="14" stroke="white" stroke-width="3" fill="none"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5s-3 3.5-3 5.5a7 7 0 0 0 7 7z"/></svg></div>', className: '', iconSize: [28, 28], iconAnchor: [14, 14] }),
  heavy_traffic: L.divIcon({ html: '<div class="bg-yellow-600 rounded-full p-1.5 border-2 border-white shadow-xl flex items-center justify-center animate-bounce"><svg viewBox="0 0 24 24" width="14" height="14" stroke="white" stroke-width="3" fill="none"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg></div>', className: '', iconSize: [28, 28], iconAnchor: [14, 14] }),
  construction: L.divIcon({ html: '<div class="bg-purple-600 rounded-full p-1.5 border-2 border-white shadow-xl flex items-center justify-center animate-bounce"><svg viewBox="0 0 24 24" width="14" height="14" stroke="white" stroke-width="3" fill="none"><rect x="2" y="18" width="20" height="2"/><path d="M10 10l4 4"/><path d="M14 10l-4 4"/><path d="M5 18V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12"/></svg></div>', className: '', iconSize: [28, 28], iconAnchor: [14, 14] }),
};

interface Props {
  locations: GridNode[];
  userLocation: UserLocation | null;
  destination: UserLocation | null;
  selectedLocation: GridNode | null;
  onSelectLocation: (loc: GridNode) => void;
  trafficOptimized?: boolean;
  alerts?: LiveAlert[];
  showTransit?: boolean;
  showHeatmap?: boolean;
  weather?: AppWeather;
}

function RecenterMap({ center, id }: { center: [number, number], id?: string }) {
  const map = useMap();
  const lastId = React.useRef<string | undefined>(id);
  const isMoving = React.useRef(false);

  useMapEvents({
    movestart: () => { isMoving.current = true; },
    moveend: () => { isMoving.current = false; },
  });

  React.useEffect(() => {
    if (!center) return;
    
    // Only recenter if the ID changed AND we are not currently moving/zooming the map manually
    if (id !== lastId.current && !isMoving.current) {
      const currentZoom = map.getZoom();
      // If the user is at a low zoom (overview), we don't force them back in unless it's an explicit selection
      const targetZoom = id && id !== 'initial' ? 15 : 13;
      
      // If user zoomed out significantly, don't interrupt their perspective
      if (currentZoom < 10 && id === 'initial') return;

      map.flyTo(center, targetZoom, {
        duration: 1.5,
        easeLinearity: 0.25,
        noMoveStart: true
      });
      lastId.current = id;
    }
  }, [center, map, id]);
  return null;
}

function MapEvents({ locations, onSelectLocation }: { locations: GridNode[], onSelectLocation: (loc: GridNode) => void }) {
  const lastCallRef = React.useRef(0);
  
  useMapEvents({
    click(e) {
      const now = Date.now();
      if (now - lastCallRef.current < 300) return; // Throttle to 300ms
      lastCallRef.current = now;

      const nearest = getNearestLocation(locations, e.latlng.lat, e.latlng.lng);
      if (nearest) {
        setTimeout(() => {
          try {
            onSelectLocation(nearest);
          } catch (e) {
            console.error("Selection error:", e);
          }
        }, 50);
      }
    },
  });
  return null;
}

function RoutingEngine({ from, to, trafficLevel }: { from: UserLocation, to: UserLocation | GridNode, trafficLevel: 'clear' | 'moderate' | 'heavy' }) {
  const map = useMap();
  const routingControlRef = React.useRef<any>(null);
  const trafficMarkerRef = React.useRef<L.CircleMarker | null>(null);
  const isCleaningUpRef = React.useRef(false);
  
  // 1. Core Setup - Run only on map initialization
  React.useEffect(() => {
    if (!map || !(L as any).Routing) return;
    
    const localMap = map;
    isCleaningUpRef.current = false;

    const initRouting = () => {
      try {
        const styles = {
          clear: { color: '#10b981', inner: '#34d399', label: 'Optimal Flow' },
          moderate: { color: '#f59e0b', inner: '#fbbf24', label: 'Moderate Traffic' },
          heavy: { color: '#ef4444', inner: '#f87171', label: 'Heavy Traffic' }
        }[trafficLevel] || { color: '#10b981', inner: '#34d399', label: 'Optimal Flow' };

        const control = (L as any).Routing.control({
          waypoints: [L.latLng(from.lat, from.lng), L.latLng((to as any).lat, (to as any).lng)],
          lineOptions: {
            styles: [
              { color: '#ffffff', weight: 12, opacity: 0.1 }, // Outer glow
              { color: styles.color, weight: 8, opacity: 0.3 }, // Main color shadow
              { color: styles.inner, weight: 3, opacity: 0.9, dashArray: '5, 10' } // Tactical dashed line
            ],
            extendToWaypoints: true,
            missingRouteTolerance: 10
          },
          show: false,
          addWaypoints: false,
          draggableWaypoints: false,
          routeWhileDragging: false,
          fitSelectedRoutes: true,
          collapsible: true,
          containerClassName: 'routing-panel-custom',
        }).addTo(localMap);

        const midLat = (from.lat + (to as any).lat) / 2;
        const midLng = (from.lng + (to as any).lng) / 2;
        const indicator = L.circleMarker([midLat, midLng], {
          radius: trafficLevel === 'heavy' ? 12 : 8,
          color: styles.color,
          fillColor: styles.color,
          fillOpacity: 0.3,
        }).addTo(localMap);
        
        indicator.bindTooltip(styles.label, { 
          permanent: true, 
          className: 'traffic-bottleneck-label'
        });

        routingControlRef.current = control;
        trafficMarkerRef.current = indicator;
      } catch (err) {
        console.debug('Routing initialization deferred or failed');
      }
    };

    initRouting();

    return () => {
      isCleaningUpRef.current = true;
      const control = routingControlRef.current;
      const indicator = trafficMarkerRef.current;
      
      routingControlRef.current = null;
      trafficMarkerRef.current = null;

      // Use microtask for cleanup to avoid interference with Leaflet's internal event propagation
      Promise.resolve().then(() => {
        try {
          if (control && (control as any)._map === localMap) {
            if (typeof (control as any).setWaypoints === 'function') {
              (control as any).setWaypoints([]);
            }
            localMap.removeControl(control);
          }
        } catch (e) {
          console.debug('Control cleanup suppressed');
        }

        try {
          if (indicator && localMap.hasLayer(indicator)) {
            indicator.unbindTooltip();
            localMap.removeLayer(indicator);
          }
        } catch (e) {
          console.debug('Indicator cleanup suppressed');
        }
      });
    };
  }, [map]);

  // 2. Propagation - Run on prop changes for existing control
  React.useEffect(() => {
    const control = routingControlRef.current;
    const indicator = trafficMarkerRef.current;
    
    if (!control || !map || isCleaningUpRef.current) return;

    try {
      const styles = {
        clear: { color: '#10b981', inner: '#34d399', label: 'Optimal Flow' },
        moderate: { color: '#f59e0b', inner: '#fbbf24', label: 'Moderate Traffic' },
        heavy: { color: '#ef4444', inner: '#f87171', label: 'Heavy Traffic' }
      }[trafficLevel];

      // Safe update waypoints
      if (typeof control.setWaypoints === 'function') {
        control.setWaypoints([
          L.latLng(from.lat, from.lng),
          L.latLng((to as any).lat, (to as any).lng)
        ]);
      }

      // Safe update indicator
      if (indicator && map.hasLayer(indicator)) {
        const midLat = (from.lat + (to as any).lat) / 2;
        const midLng = (from.lng + (to as any).lng) / 2;
        indicator.setLatLng([midLat, midLng]);
        indicator.setStyle({
          radius: trafficLevel === 'heavy' ? 12 : 8,
          color: styles.color,
          fillColor: styles.color
        });
        indicator.setTooltipContent(styles.label);
      }
    } catch (err) {
      console.debug('Routing synchronization skipped');
    }
  }, [from.lat, from.lng, (to as any).lat, (to as any).lng, trafficLevel]);

  return null;
}

const getNodeIcon = (ratio: number, isSelected: boolean) => {
  const color = ratio > 0.8 ? '#ef4444' : ratio > 0.5 ? '#f59e0b' : '#10b981';
  
  return L.divIcon({
    className: 'custom-node-icon',
    html: `
      <div class="relative flex items-center justify-center ${isSelected ? 'marker-bounce' : ''}">
        ${isSelected ? '<div class="marker-pulse"></div>' : ''}
        <div class="w-7 h-7 rounded-full border-2 border-[#050505] shadow-[0_0_12px_rgba(0,0,0,0.4)] flex items-center justify-center transition-all duration-300" 
             style="background-color: ${color}; transform: ${isSelected ? 'scale(1.3)' : 'scale(1)'};">
          <div class="w-1.5 h-1.5 bg-white rounded-full ${isSelected ? '' : 'animate-pulse'}"></div>
        </div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
};

function RecenterButton({ destination, userLocation }: { destination: UserLocation | null, userLocation: UserLocation | null }) {
  const map = useMap();
  const [active, setActive] = React.useState(false);

  return (
    <div className="absolute top-6 right-16 z-[1000] flex flex-col gap-2">
      <button 
        onClick={() => {
          setActive(true);
          const c = destination ? [destination.lat, destination.lng] : userLocation ? [userLocation.lat, userLocation.lng] : [CHENNAI_CENTER.lat, CHENNAI_CENTER.lng];
          map.flyTo(c as L.LatLngExpression, 14, {
            duration: 1.5,
            easeLinearity: 0.25
          });
          setTimeout(() => setActive(false), 2000);
        }}
        className={`bg-slate-900/90 backdrop-blur-xl border p-2.5 rounded-xl transition-all shadow-2xl hover:scale-110 active:scale-95 ${
          active ? 'text-emerald-400 border-emerald-500/50 -translate-y-1' : 'text-slate-400 border-white/10'
        }`}
        title="Recenter Map"
      >
        <Navigation size={20} className={active ? 'animate-bounce' : ''} />
      </button>
    </div>
  );
}

export default function MapComponent({ 
  locations, 
  userLocation, 
  destination, 
  selectedLocation, 
  onSelectLocation, 
  trafficOptimized, 
  alerts = [], 
  showTransit = false, 
  showHeatmap = false,
  weather
}: Props) {
  const lastSelectRef = React.useRef(0);
  const center: [number, number] = selectedLocation
    ? [selectedLocation.lat, selectedLocation.lng]
    : destination 
      ? [destination.lat, destination.lng] 
      : userLocation 
        ? [userLocation.lat, userLocation.lng] 
        : [CHENNAI_CENTER.lat, CHENNAI_CENTER.lng];

  const locationId = React.useMemo(() => {
    if (selectedLocation) return selectedLocation.id;
    if (destination) return `dest-${destination.lat}-${destination.lng}`;
    return 'initial';
  }, [selectedLocation, destination]);

  const routeTrafficLevel = React.useMemo(() => {
    if (!destination || !userLocation) return 'clear';
    if (trafficOptimized) return 'clear'; 
    
    // Check if destination is in flood zone and monsoon is ON
    const isFloodZone = FLOOD_SENSITIVE_NODES.some(name => 
      selectedLocation?.name === name || locations.find(l => l.lat === destination.lat && l.lng === destination.lng)?.name === name
    );

    if (weather?.monsoonMode && isFloodZone) return 'heavy';

    const denseNearby = locations.some(l => {
      const d = getNearestLocation([l], destination.lat, destination.lng);
      return d && l.crowd / l.capacity > 0.8 && getDistance(l.lat, l.lng, destination.lat, destination.lng) < 2;
    });
    if (denseNearby) return 'heavy';
    
    const moderateNearby = locations.some(l => {
      const d = getNearestLocation([l], destination.lat, destination.lng);
      return d && l.crowd / l.capacity > 0.5 && getDistance(l.lat, l.lng, destination.lat, destination.lng) < 3;
    });
    if (moderateNearby) return 'moderate';
    
    return 'clear';
  }, [destination, userLocation, locations, trafficOptimized, weather?.monsoonMode, selectedLocation]);

  const selectedTrafficLevel = React.useMemo(() => {
    if (!selectedLocation) return 'clear';
    const ratio = selectedLocation.crowd / selectedLocation.capacity;
    if (ratio > 0.8) return 'heavy';
    if (ratio > 0.5) return 'moderate';
    return 'clear';
  }, [selectedLocation]);

  return (
    <div className="w-full h-full relative z-10 transition-all duration-700 bg-slate-950">
      <MapContainer 
        center={center} 
        zoom={13} 
        style={{ height: "100%", width: "100%", position: "absolute", top: 0, left: 0 }}
        className="grayscale-map"
        scrollWheelZoom={true}
        inertia={true}
        inertiaDeceleration={3000}
        inertiaMaxSpeed={1500}
        easeLinearity={0.2}
        zoomAnimation={true}
        zoomSnap={0.5}
        zoomDelta={0.5}
        zoomControl={false}
      >
        <ZoomControl position="topright" />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap center={center} id={locationId} />
        <MapEvents locations={locations} onSelectLocation={onSelectLocation} />
        <RecenterButton destination={destination} userLocation={userLocation} />
        
        {showHeatmap && locations.map(loc => {
          const ratio = loc.crowd / loc.capacity;
          const color = ratio > 0.8 ? '#ef4444' : ratio > 0.4 ? '#f59e0b' : '#10b981';
          return [1000, 2000, 3000].map((r, i) => (
            <Circle 
              key={`heat-${loc.id}-${i}`}
              center={[loc.lat, loc.lng]}
              radius={r}
              pathOptions={{
                fillColor: color,
                fillOpacity: 0.04,
                weight: 0,
                stroke: false,
                interactive: false
              }}
            />
          ));
        })}

      {userLocation && (
        <Marker position={[userLocation.lat, userLocation.lng]} icon={UserIcon}>
          <Popup>You are here</Popup>
        </Marker>
      )}

      {destination && (
        <Marker position={[destination.lat, destination.lng]} icon={DestIcon}>
          <Popup>Destination</Popup>
        </Marker>
      )}

      {userLocation && (destination || selectedLocation) && (
        <RoutingEngine 
          from={userLocation} 
          to={selectedLocation || destination!} 
          trafficLevel={selectedLocation ? selectedTrafficLevel : routeTrafficLevel} 
        />
      )}

      {showTransit && METRO_LINES.map(line => {
        const positions = line.stations
          .map(sid => METRO_STATIONS.find(s => s.id === sid))
          .filter(Boolean)
          .map(s => [s!.lat, s!.lng] as [number, number]);
        
        return (
          <React.Fragment key={line.id}>
            <Polyline 
              positions={positions} 
              pathOptions={{ 
                color: line.color, 
                weight: 6, 
                opacity: 0.8,
                dashArray: '10, 10'
              }} 
            />
            {line.stations.map(sid => {
              const station = METRO_STATIONS.find(s => s.id === sid);
              if (!station) return null;
              return (
                <Circle 
                  key={sid}
                  center={[station.lat, station.lng]}
                  radius={150}
                  pathOptions={{ 
                    color: line.color, 
                    fillColor: '#fff', 
                    fillOpacity: 1, 
                    weight: 3 
                  }}
                >
                  <Popup>
                    <div className="p-2">
                      <div className="flex items-center gap-2 mb-1">
                        <Train size={14} style={{ color: line.color }} />
                        <span className="text-[10px] font-black uppercase text-slate-800">{station.name}</span>
                      </div>
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{line.name}</span>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex justify-between">
                        <span className="text-[9px] font-bold text-emerald-500">NEXT TRAIN: 4 MIN</span>
                        <span className="text-[9px] font-bold text-slate-400">FAIR: ₹20</span>
                      </div>
                    </div>
                  </Popup>
                </Circle>
              );
            })}
          </React.Fragment>
        );
      })}

      {alerts.map((alert) => (
        <Marker 
          key={alert.id} 
          position={[alert.lat, alert.lng]} 
          icon={AlertIcons[alert.type] || AlertIcons.heavy_traffic}
        >
          <Popup>
            <div className="p-2 space-y-2 min-w-[150px]">
              <div className="flex items-center gap-2">
                <div className={`p-1 rounded-lg ${alert.type === 'accident' ? 'bg-red-500/10' : 'bg-orange-500/10'}`}>
                  <AlertTriangle className="text-red-500" size={14} />
                </div>
                <span className="text-[10px] font-black text-slate-900 uppercase tracking-tight">Live {alert.type.replace('_', ' ')}</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">{alert.description || 'No additional details.'}</p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[9px] font-bold text-slate-400">REPORTED BY: {alert.userEmail.split('@')[0]}</span>
                <span className="text-[9px] font-bold text-blue-500 bg-blue-50 px-1 rounded">{alert.upvotes} CONFIRMED</span>
              </div>
            </div>
          </Popup>
        </Marker>
      ))}

      {locations.map((loc) => {
        // Color based on crowd
        const ratio = loc.crowd / loc.capacity;
        let color = "#10b981"; // green
        if (ratio > 0.8) color = "#ef4444"; // red
        else if (ratio > 0.5) color = "#f59e0b"; // yellow
        
        const isSelected = selectedLocation?.id === loc.id;

        return (
          <React.Fragment key={loc.id}>
            <Circle 
              center={[loc.lat, loc.lng]} 
              radius={isSelected ? 400 : 300} 
              pathOptions={{ 
                fillColor: color, 
                fillOpacity: isSelected ? 0.6 : 0.3,
                color: isSelected ? '#ffffff' : color, 
                weight: isSelected ? 2 : 1 
              }} 
            />
            <Marker 
              position={[loc.lat, loc.lng]}
              icon={getNodeIcon(ratio, isSelected)}
              eventHandlers={{
                click: () => {
                  const now = Date.now();
                  if (now - lastSelectRef.current < 300) return;
                  lastSelectRef.current = now;
                  
                  setTimeout(() => {
                    try {
                      onSelectLocation(loc);
                    } catch (e) {
                      console.error("Marker selection error:", e);
                    }
                  }, 50);
                }
              }}
            >
              <Tooltip 
                permanent 
                direction="top" 
                offset={[0, -15]} 
                className={`crowd-tooltip-permanent ${isSelected ? 'selected' : ''}`}
              >
                <div className="flex flex-col items-center relative">
                  {isSelected && (
                    <div className="absolute -inset-2 bg-blue-500/20 animate-pulse rounded-lg -z-10 blur-sm" />
                  )}
                  <span className="text-[9px] font-black tracking-tighter uppercase whitespace-nowrap text-white drop-shadow-md">
                    {loc.name}
                  </span>
                  <div className={`mt-0.5 px-2 py-0.5 rounded text-[8px] font-black text-white flex items-center gap-1 ${
                    ratio > 0.8 ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 
                    ratio > 0.5 ? 'bg-yellow-500 shadow-[0_0_8px_#f59e0b]' : 
                    'bg-emerald-500 shadow-[0_0_8px_#10b981]'
                  }`}>
                    {ratio > 0.8 && <Zap size={8} className="animate-pulse" />}
                    {Math.round(ratio * 100)}% FULL
                  </div>
                </div>
              </Tooltip>
              <Popup>
                <div className="font-sans p-1">
                  <h4 className="font-bold text-slate-900">{loc.name}</h4>
                  <div className="mt-2 space-y-1">
                    <div className="flex justify-between text-[10px] uppercase font-bold text-slate-500">
                      <span>Crowd</span>
                      <span className={ratio > 0.8 ? 'text-red-500' : ratio > 0.5 ? 'text-yellow-500' : 'text-emerald-500'}>
                        {Math.round(ratio * 100)}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="h-full transition-all duration-500" 
                        style={{ 
                          width: `${ratio * 100}%`,
                          backgroundColor: color 
                        }} 
                      />
                    </div>
                    <p className="text-[10px] font-bold text-slate-600 uppercase tracking-tighter">Availability: {loc.parking} Slots</p>
                  </div>
                </div>
              </Popup>
            </Marker>
          </React.Fragment>
        );
      })}
      </MapContainer>
    </div>
  );
}
