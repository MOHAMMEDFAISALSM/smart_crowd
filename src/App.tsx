import React, { useState, useEffect } from 'react';
import { 
  collection, 
  updateDoc, 
  doc, 
  onSnapshot, 
  Timestamp,
  writeBatch,
  query
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { db, auth } from './lib/firebase';
import { handleFirestoreError, OperationType } from './lib/firestoreErrorHandler';
import { getTacticalRouteBrief } from './services/aiService';
import { CHENNAI_CENTER, SEED_LOCATIONS, POPULAR_AREAS, AREA_DATA, HISTORICAL_TRAFFIC_MAP, DAYS_OF_WEEK, TIME_SLOTS, FLOOD_SENSITIVE_NODES } from './constants';
import { getRankedRecommended, getNearestLocation, getDistance } from './utils/geo';
import { MapPin, Navigation, Search, Info, CheckCircle2, Zap, X, BarChart3, Train, Bus, List, History, Award, ShieldAlert, Droplets, CloudRain, CloudSun } from 'lucide-react';
import MapComponent from './components/MapComponent';
import LocationList from './components/LocationList';
import RecommendationCard from './components/RecommendationCard';
import BookingPanel from './components/BookingPanel';
import UserBookingsList from './components/UserBookingsList';
import AreaInfoCard from './components/AreaInfoCard';
import NotificationCenter from './components/NotificationCenter';
import ChatBot from './components/ChatBot';
import HistoricalTrafficAnalysis from './components/HistoricalTrafficAnalysis';
import LiveAlertsSystem from './components/LiveAlertsSystem';
import MultiModalTransit from './components/MultiModalTransit';
import ForecastSlider from './components/ForecastSlider';
import { motion, AnimatePresence } from 'motion/react';
import { GridNode, UserLocation, AreaDetail, AppNotification, NotificationSettings, LiveAlert, AppWeather } from './types';
import Fuse from 'fuse.js';
import { useAuthState, useSignOut } from 'react-firebase-hooks/auth';
import { useReputation } from './hooks/useReputation';

export default function App() {
  const [locations, setLocations] = useState<GridNode[]>([]);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [destination, setDestination] = useState<UserLocation | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<GridNode | null>(null);
  const [selectedArea, setSelectedArea] = useState<AreaDetail | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [user] = useAuthState(auth);
  const { profile, awardPoints } = useReputation(user);
  const [trafficOptimized, setTrafficOptimized] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'map' | 'list' | 'info' | 'history' | 'transit' | 'ai'>('map');
  const [searchFilter, setSearchFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [aiBrief, setAiBrief] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [forecastOffset, setForecastOffset] = useState(0);
  const [weather, setWeather] = useState<AppWeather>({
    status: 'sunny',
    temperature: 32,
    monsoonMode: false
  });

  // Notification State
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [settings, setSettings] = useState<NotificationSettings>({
    parkingThreshold: 10,
    notificationsEnabled: true
  });
  const [triggeredAlerts, setTriggeredAlerts] = useState<Record<string, number>>({});
  const [alerts, setAlerts] = useState<LiveAlert[]>([]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error("Login error", err);
    }
  };

  useEffect(() => {
    const handleClickOutside = () => setShowSuggestions(false);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  // 1. Initial Data Load & Sync
  useEffect(() => {
    const locationsCol = collection(db, 'locations');
    const unsubscribe = onSnapshot(locationsCol, async (snapshot) => {
      const day = DAYS_OF_WEEK[new Date().getDay()];
      const hour = new Date().getHours() + forecastOffset;
      const slotIndex = Math.min(6, Math.floor((hour % 24) / 3));
      const trafficPattern = HISTORICAL_TRAFFIC_MAP[day] || HISTORICAL_TRAFFIC_MAP["Monday"];
      const currentMultiplier = trafficPattern[slotIndex];

      const locData = snapshot.docs.map(doc => {
        const data = doc.data() as GridNode;
        // Apply forecast multiplier
        let predictedCrowd = Math.min(data.capacity, Math.round(data.crowd * currentMultiplier));
        
        // Monsoon multiplier
        if (weather.monsoonMode && data.type === 'BUS') {
          predictedCrowd = Math.min(data.capacity, Math.round(predictedCrowd * 1.4));
        }

        return {
          id: doc.id,
          ...data,
          crowd: predictedCrowd
        } as GridNode;
      });

      // Sync seed locations (ensure they exist and match schema)
      const batch = writeBatch(db);
      let needsSync = false;
      
      SEED_LOCATIONS.forEach((seedLoc) => {
        const existing = locData.find(l => l.name === seedLoc.name);
        // Sync if missing OR if missing required field 'type' from old schema
        if (!existing || !existing.type) {
          needsSync = true;
          const docRef = existing ? doc(db, 'locations', existing.id) : doc(locationsCol);
          batch.set(docRef, {
            ...seedLoc,
            crowd: existing ? existing.crowd : Math.floor(Math.random() * seedLoc.capacity),
            status: existing?.status || 'OPEN',
            lastUpdated: Timestamp.now()
          });
        }
      });

      if (needsSync) {
        try {
          await batch.commit();
        } catch (e) {
          handleFirestoreError(e, OperationType.WRITE, 'locations (seed sync)');
        }
      }

      setLocations(locData);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'locations');
    });

    const alertsCol = collection(db, 'alerts');
    const unsubscribeAlerts = onSnapshot(query(alertsCol), (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as LiveAlert[];
      
      const now = Date.now();
      const activeAlerts = data.filter(a => {
        const expires = a.expiresAt?.toMillis ? a.expiresAt.toMillis() : 0;
        return expires > now;
      });
      setAlerts(activeAlerts);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'alerts');
    });

    return () => {
      unsubscribe();
      unsubscribeAlerts();
    };
  }, [forecastOffset, weather.monsoonMode]);

  // 2. Geolocation with real-time tracking
  useEffect(() => {
    let watchId: number | null = null;

    if ("geolocation" in navigator) {
      watchId = navigator.geolocation.watchPosition((position) => {
        const newLoc = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setUserLocation(newLoc);
        
        // Brief indicator
        setStatusMessage("Grid Sync: Positional Data Updated");
        setTimeout(() => setStatusMessage(null), 1500);
      }, (error) => {
        console.error("Error", error);
        if (!userLocation) {
          setStatusMessage("Protocol Fail: Location Access Denied");
        }
      }, {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      });
    }

    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  const handleUseMyLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setStatusMessage("Capture: Syncing Grid Node");
        setTimeout(() => setStatusMessage(null), 3000);
      });
    }
  };

  // 3. Search Suggestions with Fuse.js
  useEffect(() => {
    if (searchQuery.length > 1) {
      const fuse = new Fuse(POPULAR_AREAS, {
        threshold: 0.3,
        distance: 100
      });
      const results = fuse.search(searchQuery).map(r => r.item).slice(0, 5);
      setSuggestions(results);
      setShowSuggestions(results.length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [searchQuery]);

  const handleSearch = async (e: React.FormEvent, forcedQuery?: string) => {
    e.preventDefault();
    const query = forcedQuery || searchQuery;
    if (!query) return;
    
    setShowSuggestions(false);

    // Check for Area Data match
    const areaMatchKey = Object.keys(AREA_DATA).find(k => k.toLowerCase() === query.toLowerCase());
    if (areaMatchKey) {
      setSelectedArea({
        name: areaMatchKey,
        ...AREA_DATA[areaMatchKey]
      });
    } else {
      setSelectedArea(null);
    }

    // Fuse.js search on local locations
    const fuse = new Fuse<GridNode>(locations, {
      keys: ['name'],
      threshold: 0.3 // Lower threshold for better exactness
    });
    
    // Prioritize exact or strong matches first
    const results = fuse.search(query);
    const localMatch = results.length > 0 ? results[0].item : null;

    if (localMatch) {
      const target = { lat: localMatch.lat, lng: localMatch.lng };
      setDestination(target);
      setSelectedLocation(localMatch);
      setStatusMessage("Protocol Match: " + localMatch.name);
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }
    
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + " Chennai")}`);
      const data = await res.json();
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        setDestination({ lat, lng });
        
        // Find the nearest monitored location
        const nearest = getNearestLocation(locations, lat, lng);
        const distance = nearest ? getDistance(lat, lng, nearest.lat, nearest.lng) : Infinity;

        // Only auto-select if it's reasonably close (within 3km)
        if (nearest && distance < 3) {
          setSelectedLocation(nearest);
          setStatusMessage(`Target Set: ${query} (Nearest Node: ${nearest.name})`);
        } else {
          setSelectedLocation(null);
          setStatusMessage(`Area Found: ${query} (No monitored nodes within 3km)`);
        }
        setTimeout(() => setStatusMessage(null), 3000);
      } else {
        setStatusMessage("Target Not Found");
      }
    } catch {
      setStatusMessage("Search Engine Error");
    }
  };

  // 4. Real-time Simulation (Only if user has permission or for local-preview persistence)
  useEffect(() => {
    const interval = setInterval(() => {
      if (locations.length === 0 || !user) return;
      const randomIndex = Math.floor(Math.random() * locations.length);
      const loc = locations[randomIndex];
      
      const newCrowd = Math.max(0, Math.min(loc.capacity, loc.crowd + (Math.floor(Math.random() * 5) - 2)));
      const newParking = Math.max(0, Math.min(loc.capacity, loc.parking + (Math.floor(Math.random() * 3) - 1)));
      
      updateDoc(doc(db, 'locations', loc.id), {
        crowd: newCrowd,
        parking: newParking,
        lastUpdated: Timestamp.now()
      }).catch((e) => handleFirestoreError(e, OperationType.UPDATE, `locations/${loc.id} (simulation)`));
    }, 10000); // Slower updates to save quota
    return () => clearInterval(interval);
  }, [locations, user]);

  const recommended = getRankedRecommended(
    locations, 
    destination?.lat || userLocation?.lat || CHENNAI_CENTER.lat, 
    destination?.lng || userLocation?.lng || CHENNAI_CENTER.lng
  );

  const displayedNodes = recommended.filter(loc => {
    const matchesSearch = loc.name.toLowerCase().includes(searchFilter.toLowerCase());
    const matchesType = typeFilter === 'ALL' || loc.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const bestLocation = recommended[0];

  // 6. AI Brief Generation
  useEffect(() => {
    if (!destination || activeTab !== 'ai') return;
    
    const fetchBrief = async () => {
      setIsAiLoading(true);
      const isFloodProne = (selectedLocation || bestLocation) ? FLOOD_SENSITIVE_NODES.includes((selectedLocation || bestLocation).name) : false;
      const brief = await getTacticalRouteBrief(userLocation, selectedLocation || bestLocation, alerts, locations, weather, isFloodProne);
      setAiBrief(brief);
      setIsAiLoading(false);
    };

    fetchBrief();
  }, [destination, activeTab, alerts, selectedLocation, bestLocation, weather]);
  useEffect(() => {
    if (!settings.notificationsEnabled || !selectedLocation) return;

    const currentLoc = locations.find(l => l.id === selectedLocation.id);
    if (!currentLoc) return;

    const lastAlertedCount = triggeredAlerts[currentLoc.id];
    
    // Trigger condition: parking drops below threshold and we haven't alerted for this exact count recently
    if (currentLoc.parking <= settings.parkingThreshold && lastAlertedCount !== currentLoc.parking) {
      const newNotification: AppNotification = {
        id: Math.random().toString(36).substr(2, 9),
        locationId: currentLoc.id,
        locationName: currentLoc.name,
        message: `CRITICAL: Parking at ${currentLoc.name} is low (${currentLoc.parking} slots remaining)`,
        type: 'parking_low',
        timestamp: Timestamp.now(),
        read: false,
        parkingCount: currentLoc.parking
      };

      setNotifications(prev => [newNotification, ...prev].slice(0, 50));
      setTriggeredAlerts(prev => ({ ...prev, [currentLoc.id]: currentLoc.parking }));
      
      // Also show as a temporary status message
      setStatusMessage(`ALERT: ${currentLoc.name} parking low!`);
      setTimeout(() => setStatusMessage(null), 5000);
    }
  }, [locations, selectedLocation, settings, triggeredAlerts]);

  const getRouteStatus = () => {
    if (!destination || !userLocation) return null;
    const dist = getDistance(userLocation.lat, userLocation.lng, destination.lat, destination.lng);
    const nearbyHighDensity = locations.some(l => {
      const d = getDistance(l.lat, l.lng, destination.lat, destination.lng);
      return d < 2 && l.crowd / l.capacity > 0.8;
    });

    const now = new Date();
    const currentDay = DAYS_OF_WEEK[now.getDay() === 0 ? 6 : now.getDay() - 1];
    const currentHour = now.getHours();
    
    // Simple heuristic to match hour to time slot index
    let timeSlotIndex = 0;
    if (currentHour >= 9 && currentHour < 11) timeSlotIndex = 0;
    else if (currentHour >= 11 && currentHour < 13) timeSlotIndex = 1;
    else if (currentHour >= 13 && currentHour < 15) timeSlotIndex = 2;
    else if (currentHour >= 15 && currentHour < 17) timeSlotIndex = 3;
    else if (currentHour >= 17 && currentHour < 19) timeSlotIndex = 4;
    else if (currentHour >= 19 && currentHour < 21) timeSlotIndex = 5;
    else if (currentHour >= 21 || currentHour < 9) timeSlotIndex = 6;

    const historicalMultiplier = HISTORICAL_TRAFFIC_MAP[currentDay]?.[timeSlotIndex] || 1.0;
    const historicalContext = historicalMultiplier > 1.4 ? `Heavy ${currentDay} Traffic` : historicalMultiplier < 0.9 ? `Clear ${currentDay} Flow` : `Typical ${currentDay} Patterns`;

    const primaryRoute = {
      id: 'primary',
      name: trafficOptimized ? 'AI Optimized' : 'Direct Path',
      distance: dist.toFixed(1),
      time: Math.round(dist * (nearbyHighDensity && !trafficOptimized ? 5.5 : 3.5) * historicalMultiplier), 
      status: nearbyHighDensity ? 'Dense Traffic Detected' : 'Optimal Flow',
      historicalStatus: historicalContext,
      isFastest: trafficOptimized || !nearbyHighDensity,
      type: 'primary'
    };

    const alt1 = {
      id: 'alt1',
      name: 'Bypass Route',
      distance: (dist * 1.25).toFixed(1),
      time: Math.round(dist * 1.25 * 4.0 * historicalMultiplier),
      status: 'Steady Flow',
      historicalStatus: `Standard ${currentDay} Bypass`,
      isFastest: false,
      type: 'alternative'
    };

    const alt2 = {
      id: 'alt2',
      name: 'Coastal Path',
      distance: (dist * 1.6).toFixed(1),
      time: Math.round(dist * 1.6 * 4.2 * (historicalMultiplier * 0.8)), // Coastal often avoids peak city traffic
      status: 'Scenic / Clear',
      historicalStatus: `Quiet ${currentDay} Corridor`,
      isFastest: false,
      type: 'alternative'
    };

    return {
      routes: [primaryRoute, alt1, alt2]
    };
  };

  const routeStatus = getRouteStatus();

  if (!user) {
    return (
      <div className="min-h-screen bg-[#050510] flex items-center justify-center p-6 font-sans">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(37,99,235,0.1),transparent_70%)]" />
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-slate-900/50 border border-white/10 rounded-3xl p-8 text-center backdrop-blur-xl relative z-10"
        >
          <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-blue-500/30">
            <Zap className="text-blue-400" size={32} />
          </div>
          <h1 className="text-2xl font-black text-white italic mb-2 tracking-tight uppercase">Chennai Grid</h1>
          <p className="text-slate-400 text-xs mb-8 uppercase tracking-[0.2em] font-bold">Protocol Initialization Required</p>
          
          <button 
            onClick={handleLogin}
            className="w-full bg-white text-black py-4 rounded-xl font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3 hover:bg-blue-500 hover:text-white transition-all shadow-xl"
          >
            Authenticate with Google
          </button>
          
          <p className="mt-8 text-[9px] text-slate-600 font-bold uppercase tracking-widest leading-loose">
            Secure Node Connection • Real-time Telemetry • Community Verified
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-[#050505] text-slate-400 font-sans overflow-hidden">
      {/* Premium Integrated Header */}
      <header className="h-14 flex items-center justify-between px-6 bg-[#050505]/80 backdrop-blur-2xl border-b border-white/5 z-[1000] relative overflow-hidden shrink-0">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-transparent pointer-events-none" />
        
        <div className="flex items-center gap-12 relative">
          <div className="flex items-center gap-3 group cursor-default">
            <div className="relative">
              <div className="absolute inset-0 bg-emerald-500/20 blur-lg rounded-full group-hover:bg-emerald-500/40 transition-all" />
              <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center relative border border-white/10 shadow-xl transition-transform group-hover:scale-110">
                <Navigation className="text-white" size={18} />
              </div>
            </div>
            <div>
              <h1 className="tech-heading text-lg leading-none group-hover:text-emerald-400 transition-colors">CHNI<span className="opacity-40">-</span>SMART</h1>
              <p className="tech-label text-[7px] mt-1 tracking-[0.4em] opacity-60">Neural Network Traffic Control</p>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-0.5 bg-white/5 p-1 rounded-xl border border-white/5 h-9">
            {(['map', 'ai', 'transit', 'history', 'list'] as const).map((tab) => (
              <button 
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`px-6 h-full rounded-lg text-[9px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 ${
                  activeTab === tab 
                  ? 'bg-white/10 text-white shadow-xl ring-1 ring-white/10' 
                  : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <div className={`w-1 h-1 rounded-full ${activeTab === tab ? 'bg-emerald-500' : 'bg-slate-700'}`} />
                {tab === 'ai' ? 'Tactical AI' : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 relative">
          <div className="hidden md:flex relative group">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
              <Search className="text-slate-600" size={12} />
              <div className="w-px h-3 bg-white/5" />
            </div>
            <input 
              type="text"
              placeholder="SEARCH SECURE SECTOR..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(e)}
              className="bg-white/5 border border-white/5 rounded-xl py-2 pl-10 pr-4 text-[9px] font-black tracking-widest text-white placeholder:text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500/30 focus:bg-white/10 transition-all w-60 uppercase"
            />
          </div>

          {userLocation && (
            <>
              <button 
                onClick={() => setShowHeatmap(!showHeatmap)}
                className={`hidden sm:flex items-center justify-center p-2 rounded-xl border transition-all shadow-xl ${
                  showHeatmap ? 'bg-orange-500/10 border-orange-500/30 text-orange-500' : 'bg-white/5 border-white/5 text-slate-500 hover:text-orange-500 hover:bg-orange-500/10'
                }`}
                title="Congestion Heatmap"
              >
                <BarChart3 size={14} className={showHeatmap ? 'animate-pulse' : ''} />
              </button>

              <button 
                onClick={() => setWeather(prev => ({ 
                  ...prev, 
                  monsoonMode: !prev.monsoonMode,
                  status: prev.monsoonMode ? 'sunny' : 'stormy',
                  temperature: prev.monsoonMode ? 32 : 24
                }))}
                className={`hidden sm:flex items-center justify-center p-2 rounded-xl border transition-all shadow-xl ${
                  weather.monsoonMode ? 'bg-blue-500/10 border-blue-500/30 text-blue-500' : 'bg-white/5 border-white/5 text-slate-500 hover:text-blue-500 hover:bg-blue-500/10'
                }`}
                title="Toggle Monsoon Mode"
              >
                <Droplets size={14} className={weather.monsoonMode ? 'animate-bounce' : ''} />
              </button>

              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-xl border border-white/5">
                {weather.status === 'sunny' ? (
                  <CloudSun size={14} className="text-orange-400" />
                ) : (
                  <CloudRain size={14} className="text-blue-400 animate-pulse" />
                )}
                <span className="text-[9px] font-black text-white uppercase tracking-tighter">{weather.temperature}°C</span>
              </div>

              <button 
                onClick={handleUseMyLocation}
                className="hidden sm:flex items-center justify-center p-2 rounded-xl bg-white/5 border border-white/5 text-slate-500 hover:text-emerald-500 hover:bg-emerald-500/10 transition-all shadow-xl"
                title="Locate Me"
              >
                <MapPin size={14} />
              </button>
            </>
          )}

          <div className="w-px h-6 bg-white/5 mx-2 hidden sm:block" />

          <NotificationCenter 
            notifications={notifications}
            settings={settings}
            onUpdateSettings={setSettings}
            onClearNotifications={() => setNotifications([])}
            onMarkAsRead={(id) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))}
          />

          {user ? (
            <div className="flex items-center gap-4 pl-4 border-l border-white/5 h-8">
              {profile && (
                <div className="flex items-center gap-3 bg-white/5 pl-2 pr-1 py-1 rounded-xl border border-white/5 group hover:border-emerald-500/30 transition-all cursor-default">
                  <div className="flex flex-col items-end">
                    <span className="text-[7px] font-black text-emerald-500 uppercase tracking-widest leading-none mb-1">{profile.rank}</span>
                    <span className="text-[9px] text-white font-black leading-none">{profile.points} XP</span>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 group-hover:bg-emerald-500/20 transition-all">
                    <Award size={14} className="text-emerald-500" />
                  </div>
                </div>
              )}
              <div className="text-right hidden sm:block">
                <p className="text-[9px] font-black text-white uppercase tracking-tighter leading-none">{user.displayName || user.email?.split('@')[0]}</p>
                <p className="text-[7px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Verified Guardian</p>
              </div>
              <button 
                onClick={() => auth.signOut()}
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center hover:bg-red-500/10 hover:border-red-500/20 transition-all group"
              >
                <X size={12} className="text-slate-600 group-hover:text-red-500" />
              </button>
            </div>
          ) : (
            <button onClick={handleLogin} className="tech-button-primary !py-2 !px-4 !rounded-lg border border-emerald-400/30">
              Initialize
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden relative">
        {/* Intelligence Sidebar (Left) */}
        <aside className={`
          absolute lg:relative inset-y-0 left-0 w-full sm:w-80 glass-panel border-r border-white/5 flex flex-col shrink-0 z-50 transition-all duration-500
          ${(activeTab === 'list' || activeTab === 'info' || activeTab === 'ai') ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <div className="p-6 border-b border-white/5 overflow-hidden group shrink-0">
            <div className="flex items-center justify-between mb-6">
              <h2 className="tech-label">
                {activeTab === 'ai' ? 'TACTICAL AI' : (selectedLocation ? 'NODE SENSOR' : 'INTELLIGENCE HUB')}
              </h2>
              <div className="flex items-center gap-1.5 p-1 bg-white/5 rounded-lg border border-white/5">
                <button 
                  onClick={() => setTrafficOptimized(!trafficOptimized)}
                  className={`p-1.5 rounded transition-all ${trafficOptimized ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-600 hover:text-slate-400'}`}
                  title="AI Traffic Optimization"
                >
                  <Zap size={14} className={trafficOptimized ? 'animate-pulse' : ''} />
                </button>
                <button 
                  onClick={() => {
                    if (selectedLocation) {
                      setSelectedLocation(null);
                      if (window.innerWidth < 1024) setActiveTab('list');
                    } else {
                      setActiveTab('map');
                    }
                  }}
                  className="p-1.5 text-slate-400 hover:text-white transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4 mb-4">
              {activeTab === 'list' && !selectedLocation && (
                <>
                  <div className="relative group">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-500 transition-colors" />
                    <input 
                      type="text"
                      placeholder="SEARCH NODES..."
                      className="w-full bg-white/5 border border-white/5 rounded-xl py-2 pl-9 pr-4 text-[10px] font-black tracking-widest text-white focus:outline-none focus:border-emerald-500/30 uppercase placeholder:text-slate-700"
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar scrollbar-hide">
                    {['ALL', 'PARKING', 'METRO', 'BUS'].map(type => (
                      <button 
                        key={type}
                        onClick={() => setTypeFilter(type)}
                        className={`px-3 py-1 border rounded-lg text-[8px] font-black transition-all uppercase tracking-widest whitespace-nowrap ${
                          typeFilter === type 
                          ? 'bg-emerald-500 border-emerald-500 text-white' 
                          : 'bg-white/5 border-white/5 text-slate-500 hover:text-white'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <AnimatePresence mode="wait">
              {activeTab === 'ai' ? (
                <motion.div
                  key="ai-brief"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-3xl -mr-16 -mt-16 pointer-events-none" />
                    <div className="flex items-center gap-3 mb-4">
                      <Zap size={16} className="text-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Neural Intelligence Analysis</span>
                    </div>
                    
                    {isAiLoading ? (
                      <div className="py-8 flex flex-col items-center justify-center gap-4">
                        <div className="w-10 h-10 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                        <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest animate-pulse">Scanning Sectors...</p>
                      </div>
                    ) : (
                      <div className="relative">
                        <div className="text-[11px] text-slate-300 leading-relaxed font-medium italic relative z-10">
                          "{aiBrief || 'Awaiting sector data. Select a destination or active node to begin tactical optimization.'}"
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-4">
                          <div className="flex flex-col">
                            <span className="text-[7px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Risk Score</span>
                            <span className="text-[10px] text-white font-black">{weather.monsoonMode ? '7.8/10' : '2.4/10'}</span>
                          </div>
                          <div className="flex flex-col text-right">
                            <span className="text-[7px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Tactical Mode</span>
                            <span className="text-[10px] text-emerald-500 font-black">{weather.monsoonMode ? 'MONSOON' : 'OPTIMIZED'}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {weather.monsoonMode && (
                    <motion.div 
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-start gap-4 relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 blur-2xl -mr-12 -mt-12" />
                      <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0 border border-blue-500/20 shadow-lg shadow-blue-500/10">
                        <CloudRain size={20} className="text-blue-400" />
                      </div>
                      <div>
                        <h4 className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Monsoon Response Active</h4>
                        <p className="text-[9px] text-slate-400 leading-relaxed font-medium">Predictive AI is favoring Metro nodes. Metro reliability is 98% vs 45% for surface transit in potential flood sectors.</p>
                      </div>
                    </motion.div>
                  )}

                  {!destination && (
                    <div className="p-4 bg-white/5 border border-white/5 rounded-xl text-center">
                      <Navigation size={20} className="mx-auto mb-2 text-slate-700" />
                      <p className="text-[8px] font-bold text-slate-500 uppercase tracking-[0.2em]">Route Target Required</p>
                    </div>
                  )}
                </motion.div>
              ) : selectedLocation ? (
                <motion.div
                  key={selectedLocation.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <div className="flex items-center gap-3 mb-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse" />
                    <span className="text-[9px] font-black text-emerald-400 uppercase tracking-[0.2em] neon-glow-emerald">Active Prediction</span>
                  </div>
                  <h3 className="tech-heading text-2xl mb-6 group-hover:text-emerald-400 transition-colors uppercase truncate leading-tight">{selectedLocation.name}</h3>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <div className="tech-card !p-4 group/stat">
                      <p className="tech-label !text-[8px] mb-2">Crowd Density</p>
                      <p className={`text-xl font-black transition-colors ${selectedLocation.crowd/selectedLocation.capacity > 0.8 ? 'text-red-500 neon-glow-red' : 'text-emerald-500 neon-glow-emerald'}`}>
                        {Math.round((selectedLocation.crowd / selectedLocation.capacity) * 100)}%
                      </p>
                    </div>
                    <div className="tech-card !p-4">
                      <p className="tech-label !text-[8px] mb-2">Parking</p>
                      <p className="text-xl font-black text-white">
                        {selectedLocation.parking}
                        <span className="text-[10px] text-slate-600 ml-1 tracking-tighter">FREE</span>
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 group-hover:border-emerald-500/30 transition-all mb-6">
                    <p className="tech-label !text-[8px] mb-2">Neural Prediction</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-baseline gap-1">
                        <span className="text-lg font-black text-white italic">Peak-40</span>
                        <span className="text-[8px] text-slate-600 font-bold uppercase tracking-widest">Expected</span>
                      </div>
                      <div className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[8px] font-black rounded-lg border border-blue-500/20">
                        CONF: 94%
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={() => setActiveTab('info')}
                    className="w-full tech-button-primary !py-4 mb-2"
                  >
                    SELECT FOR LOGISTICS
                  </button>
                  <p className="text-[8px] text-slate-500 text-center font-bold uppercase tracking-[0.2em] italic opacity-40">
                    Neural Grid Handshake Verified
                  </p>
                </motion.div>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-12 text-center">
                  <div className="relative mb-6 flex justify-center">
                    <div className="absolute inset-0 bg-emerald-500/5 blur-xl rounded-full animate-pulse" />
                    <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center relative">
                      <Navigation size={32} className="text-slate-800" />
                    </div>
                  </div>
                  <h4 className="tech-heading text-[11px] uppercase tracking-[0.2em] mb-2">Ready for Uplink</h4>
                  <p className="tech-label !text-[8px] leading-relaxed max-w-[180px] mx-auto text-slate-600">
                    Synchronize your location with the smart grid to view traffic intelligence.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Location List View */}
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
            <div className="flex items-center justify-between mb-6">
              <h2 className="tech-label">Monitored Sectors</h2>
              <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-500 text-[8px] font-black rounded">{locations.length} ONLINE</span>
            </div>
            
            <LocationList 
              locations={displayedNodes} 
              selectedId={selectedLocation?.id} 
              onSelect={(loc) => {
                setSelectedLocation(loc);
                if (window.innerWidth < 1024) setActiveTab('info');
              }} 
            />
          </div>

          {/* City Guardian Stats Section */}
          {profile && (
            <div className="p-6 border-t border-white/5 bg-emerald-500/5 relative overflow-hidden shrink-0">
              <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" />
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={14} className="text-emerald-500" />
                  <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Guardian Rank</h3>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500 text-black text-[9px] font-black rounded italic">
                  <Award size={10} />
                  {profile.rank}
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[7px] font-black text-slate-500 uppercase tracking-widest mb-1">Total Intelligence XP</span>
                    <span className="text-sm font-black text-white italic">{profile.points} Units</span>
                  </div>
                  <div className="flex flex-col text-right">
                    <span className="text-[7px] font-black text-slate-500 uppercase tracking-widest mb-1">Verified Reports</span>
                    <span className="text-[10px] text-emerald-500 font-black tracking-tighter">{profile.reportsCount} SECURED</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[8px] font-black uppercase tracking-widest text-slate-600">
                    <span>Rank Progression</span>
                    <span>{Math.min(100, (profile.points % 500) / 5)}%</span>
                  </div>
                  <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-emerald-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (profile.points % 500) / 5)}%` }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Global Hub Overlay Tabs (Conditional Sidebar Right) */}
        <AnimatePresence>
          {(activeTab === 'history' || activeTab === 'transit') && (
            <motion.aside 
              initial={{ x: 400 }}
              animate={{ x: 0 }}
              exit={{ x: 400 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute inset-y-0 right-0 w-full md:w-[450px] glass-panel z-[100] border-l border-white/10 flex flex-col shadow-2xl"
            >
              <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/5">
                <div>
                  <h2 className="tech-heading text-2xl uppercase tracking-tighter">
                    {activeTab === 'transit' ? 'Multi-Modal Intelligence' : 'Stream Analytics'}
                  </h2>
                  <p className="tech-label text-[8px] mt-1 uppercase tracking-widest opacity-60">Real-time sync protocols active</p>
                </div>
                <button 
                  onClick={() => setActiveTab('map')}
                  className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center hover:bg-white/10 transition-all group"
                >
                  <X size={20} className="text-slate-400 group-hover:text-white" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                {activeTab === 'history' && <HistoricalTrafficAnalysis />}
                {activeTab === 'transit' && (
                  <MultiModalTransit 
                    userLocation={userLocation}
                    destination={destination || selectedLocation}
                    locations={locations}
                  />
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Neural Grid Map (Center) */}
        <section className="flex-1 relative bg-slate-900 z-10 transition-all duration-500">
          <MapComponent 
            locations={recommended} 
            userLocation={userLocation} 
            destination={destination}
            onSelectLocation={(loc: GridNode) => {
              setSelectedLocation(loc);
              // Find if this location belongs to a known popular area
              const areaKey = Object.keys(AREA_DATA).find(key => loc.name.includes(key) || key.includes(loc.name.replace(' Bus Stop', '').replace(' Parking', '').replace(' Metro', '').replace(' Node', '')));
              if (areaKey) {
                setSelectedArea({
                  name: areaKey,
                  ...AREA_DATA[areaKey]
                });
              } else {
                setSelectedArea(null);
              }
            }}
            selectedLocation={selectedLocation}
            trafficOptimized={trafficOptimized}
            alerts={alerts}
            showTransit={activeTab === 'transit'}
            showHeatmap={showHeatmap}
            weather={weather}
          />

          <ForecastSlider value={forecastOffset} onChange={setForecastOffset} />

          <AnimatePresence>
            {statusMessage && (
              <motion.div 
                initial={{ opacity: 0, y: -20, x: '-50%' }}
                animate={{ opacity: 1, y: 0, x: '-50%' }}
                exit={{ opacity: 0, y: -20, x: '-50%' }}
                className="absolute top-6 left-1/2 z-[100] glass-panel-light px-6 py-3 rounded-full border border-emerald-500/30 flex items-center gap-3 shadow-2xl"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_#10b981]" />
                <span className="text-[10px] font-black text-white uppercase tracking-[0.2em] italic">{statusMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Map Overlay Visuals */}
          <div className="absolute top-20 right-6 pointer-events-none flex flex-col items-end gap-3 z-40 hidden sm:flex">
             <div className="glass-panel-light py-2 px-4 rounded-xl flex items-center gap-4 border-r-2 border-r-emerald-500 backdrop-blur-xl">
               <div className="flex flex-col text-right">
                 <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Local Pulse</span>
                 <span className="text-[10px] text-white font-black uppercase italic">Neural Sync: ON</span>
               </div>
               <div className="w-px h-6 bg-white/10" />
               <div className="flex flex-col text-right">
                 <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Grid Load</span>
                 <span className="text-[10px] text-emerald-500 font-black uppercase">Low (14%)</span>
               </div>
             </div>
          </div>

          <div className="absolute bottom-32 left-6 lg:bottom-6 lg:left-6 z-40 pointer-events-auto hidden sm:block">
             <div className="glass-panel p-4 rounded-2xl flex flex-col gap-2 min-w-[140px] border border-white/5 backdrop-blur-xl">
               <h4 className="tech-label !text-[7px]">Heat-Map Signature</h4>
               <div className="flex flex-col gap-2">
                 <div className="flex items-center gap-3">
                   <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]" />
                   <span className="text-[9px] font-black text-white uppercase tracking-wider">Critical</span>
                 </div>
                 <div className="flex items-center gap-3">
                   <div className="w-2 h-2 rounded-full bg-yellow-400 shadow-[0_0_10px_#fbbf24]" />
                   <span className="text-[9px] font-black text-white uppercase tracking-wider">Warning</span>
                 </div>
                 <div className="flex items-center gap-3">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_#10b981]" />
                   <span className="text-[9px] font-black text-white uppercase tracking-wider">Optimal</span>
                 </div>
               </div>
             </div>
          </div>
        </section>

        {/* Info/Selection Panel - Right Side */}
        <aside className={`
          absolute lg:relative inset-y-0 right-0 w-full lg:w-96 glass-panel border-l border-white/5 flex flex-col shrink-0 z-50 transition-all duration-500
          ${activeTab === 'info' ? 'translate-x-0' : 'translate-x-full lg:translate-x-0 lg:hidden'}
          ${selectedLocation && activeTab === 'info' ? 'lg:flex' : ''}
        `}>
          <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/5 shrink-0">
             <h2 className="tech-heading text-xl uppercase tracking-tighter">SECURE NODE</h2>
             <button 
               onClick={() => setActiveTab('map')}
               className="lg:hidden w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center"
             >
               <X size={20} className="text-slate-400" />
             </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 pb-32 custom-scrollbar relative">
            <AnimatePresence mode="wait">
              {selectedLocation ? (
                <motion.div
                  key={selectedLocation.id}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 30 }}
                  className="h-full"
                >
                  <BookingPanel 
                    location={selectedLocation} 
                    distance={recommended.find(r => r.id === selectedLocation.id)?.distance}
                    onClose={() => {
                      setSelectedLocation(null);
                      setActiveTab('map');
                    }}
                    onBookingSuccess={() => {
                      setStatusMessage("Protocol Success: Node Captured");
                      setTimeout(() => setStatusMessage(null), 3000);
                    }}
                  />
                </motion.div>
              ) : (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full flex flex-col items-center justify-center text-center opacity-40 px-6 py-20"
                >
                  <div className="w-20 h-20 rounded-3xl bg-white/5 border border-white/5 flex items-center justify-center mb-8">
                    <Info size={40} className="text-slate-700" />
                  </div>
                  <h3 className="tech-heading text-[11px] uppercase tracking-[0.3em] mb-4">Neural Grid Standby</h3>
                  <p className="tech-label !text-[8px] leading-relaxed max-w-[240px] mx-auto mb-12">
                    Awaiting node assignment. Select a grid point to initialize data bridge and secure reservation.
                  </p>

                  <div className="w-full text-left">
                    <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-2">
                      <span className="tech-label !text-[8px]">System Grid Log</span>
                      <span className="text-[8px] font-black text-slate-600">HISTORY ACTIVE</span>
                    </div>
                    <UserBookingsList onSelectLocation={(id) => {
                      const loc = locations.find(l => l.id === id);
                      if (loc) {
                        setSelectedLocation(loc);
                        setActiveTab('info');
                      }
                    }} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </aside>

        {/* Fixed Bottom Navigation for Mobile */}
        <div className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] w-[92%] max-w-sm">
           <div className="glass-panel p-2 rounded-2xl flex items-center justify-between shadow-2xl border border-white/10 overflow-x-auto scrollbar-hide">
             {[
               { id: 'map', icon: Navigation, label: 'GRID' },
               { id: 'list', icon: List, label: 'LIST' },
               { id: 'ai', icon: Zap, label: 'AI' },
               { id: 'transit', icon: Train, label: 'TRANSIT', highlight: true },
               { id: 'history', icon: History, label: 'STREAM' },
               { id: 'info', icon: CheckCircle2, label: 'NODE' }
             ].map((tab) => (
               <button
                 key={tab.id}
                 onClick={() => {
                   setActiveTab(tab.id as any);
                   if (tab.id === 'list') {
                     setSelectedLocation(null);
                   }
                 }}
                 className={`flex flex-col items-center gap-1.5 px-4 py-2.5 rounded-xl transition-all relative ${
                   activeTab === tab.id 
                   ? 'bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]' 
                   : 'text-slate-500 hover:text-slate-300'
                 }`}
               >
                 {tab.highlight && <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-bounce shadow-[0_0_8px_#ef4444]" />}
                 <tab.icon size={18} />
                 <span className="text-[7px] font-black uppercase tracking-widest">{tab.label}</span>
               </button>
             ))}
           </div>
        </div>
      </main>

      <div className="fixed bottom-24 right-6 lg:bottom-6 lg:right-6 z-[180] flex flex-col gap-4 items-end pointer-events-none">
        <div className="pointer-events-auto">
          <LiveAlertsSystem />
        </div>
        <div className="pointer-events-auto">
          <ChatBot />
        </div>
      </div>
    </div>
  );
}
