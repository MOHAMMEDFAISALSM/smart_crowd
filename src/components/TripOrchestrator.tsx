import React from 'react';
import { motion } from 'motion/react';
import { Train, Bus, Bike, MapPin, ArrowRight, Zap, CheckCircle2, Clock, Navigation } from 'lucide-react';
import { GridNode, UserLocation } from '../types';
import { METRO_STATIONS } from '../transit_data';
import { getNearestLocation, getDistance } from '../utils/geo';

interface Props {
  userLocation: UserLocation | null;
  destination: GridNode | null;
  locations: GridNode[];
}

export default function TripOrchestrator({ userLocation, destination, locations }: Props) {
  if (!destination || !userLocation) {
    return (
      <div className="p-8 text-center bg-white/5 rounded-3xl border border-dashed border-white/10">
        <Navigation size={32} className="mx-auto mb-4 text-slate-700" />
        <h3 className="text-[11px] font-black text-white uppercase tracking-widest mb-2">Target Required</h3>
        <p className="text-[9px] text-slate-500 font-medium uppercase leading-relaxed">
          Select a destination from the grid to generate a multi-modal mission brief.
        </p>
      </div>
    );
  }

  // Find nearest parking to user
  const parkingNodes = locations.filter(l => l.type === 'PARKING');
  const nearestParking = getNearestLocation(parkingNodes, userLocation.lat, userLocation.lng);

  // Find nearest metro to destination
  const nearestMetroToDest = getNearestLocation(METRO_STATIONS, destination.lat, destination.lng);

  // Find nearest metro to parking
  const nearestMetroToParking = nearestParking 
    ? getNearestLocation(METRO_STATIONS, nearestParking.lat, nearestParking.lng)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Zap size={14} className="text-emerald-500 animate-pulse" />
          <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Multi-Modal Mission</h3>
        </div>
        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest italic">Optimized by Neural Grid</span>
      </div>

      <div className="space-y-4">
        {/* Step 1: Parking */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative flex gap-4"
        >
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
              <Bike size={16} className="text-orange-500" />
            </div>
            <div className="w-px h-full bg-gradient-to-b from-orange-500/50 to-emerald-500/50 my-2" />
          </div>
          <div className="pb-8">
            <div className="flex items-center gap-3 mb-1">
              <span className="text-[10px] font-black text-white uppercase truncate">
                {nearestParking?.name || 'Vadapalani Node'}
              </span>
              <span className="px-2 py-0.5 bg-orange-500/10 text-orange-500 text-[7px] font-black rounded uppercase">Stage 1: Secure Vehicle</span>
            </div>
            <p className="text-[9px] text-slate-500 font-medium">Park at designated node. Capacity: {nearestParking?.capacity} nodes available.</p>
            <div className="mt-2 flex items-center gap-2">
              <Clock size={10} className="text-slate-700" />
              <span className="text-[8px] font-bold text-slate-600 uppercase tracking-widest">3 min walk to transit</span>
            </div>
          </div>
        </motion.div>

        {/* Step 2: Transit */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="relative flex gap-4"
        >
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <Train size={16} className="text-emerald-500" />
            </div>
            <div className="w-px h-full bg-gradient-to-b from-emerald-500/50 to-blue-500/50 my-2" />
          </div>
          <div className="pb-8">
            <div className="flex items-center gap-3 mb-1">
              <span className="text-[10px] font-black text-white uppercase truncate">
                {nearestMetroToParking?.name || 'Alandur Metro'}
              </span>
              <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-500 text-[7px] font-black rounded uppercase text-emerald-500/80">Stage 2: MRTS / METRO</span>
            </div>
            <p className="text-[9px] text-slate-500 font-medium italic">Transit to {nearestMetroToDest?.name}.</p>
            <div className="mt-2 bg-white/5 border border-white/5 p-2 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span className="text-[8px] font-black text-slate-300 uppercase">Blue Line (4 stops)</span>
              </div>
              <span className="text-[8px] font-black text-emerald-500 tracking-tighter">WAIT: 2M</span>
            </div>
          </div>
        </motion.div>

        {/* Step 3: Final Mile */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="relative flex gap-4"
        >
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/10">
              <MapPin size={16} className="text-blue-500" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-[10px] font-black text-white uppercase truncate">
                {destination.name}
              </span>
              <span className="px-2 py-0.5 bg-blue-500/10 text-blue-500 text-[7px] font-black rounded uppercase">Final Extraction</span>
            </div>
            <p className="text-[9px] text-slate-500 font-medium">Exit station. Destination is 450m East.</p>
            <div className="mt-4 p-3 bg-emerald-500 rounded-xl flex items-center justify-between group cursor-pointer hover:scale-[1.02] transition-all">
              <div className="flex items-center gap-3">
                <CheckCircle2 size={16} className="text-black" />
                <div className="flex flex-col">
                  <span className="text-[8px] font-black text-black/60 uppercase leading-none mb-1">Total Mission Time</span>
                  <span className="text-sm font-black text-black tracking-tighter leading-none italic uppercase">18 Minutes</span>
                </div>
              </div>
              <ArrowRight size={16} className="text-black group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
