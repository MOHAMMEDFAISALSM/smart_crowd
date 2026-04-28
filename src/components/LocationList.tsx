import React from 'react';
import { GridNode } from '../types';
import { Users, Car, MapPin, ChevronRight, Activity, Zap, Search } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  locations: (GridNode & { distance?: number })[];
  onSelect: (loc: GridNode) => void;
  selectedId?: string;
}

export default function LocationList({ locations, onSelect, selectedId }: Props) {
  return (
    <div className="space-y-4 pb-20">
      {locations.length === 0 ? (
        <div className="py-20 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-white/5 border border-white/5 flex items-center justify-center mb-4">
            <Search size={20} className="text-slate-700" />
          </div>
          <p className="tech-label !text-[8px] text-slate-600">No nodes found in this sector</p>
        </div>
      ) : locations.map((loc, idx) => {
        const crowdRatio = loc.crowd / loc.capacity;
        const isFull = loc.parking === 0;
        const isCrowded = crowdRatio > 0.8;
        const isMed = crowdRatio > 0.5 && crowdRatio <= 0.8;

        return (
          <motion.div
            key={loc.id}
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            onClick={() => onSelect(loc)}
            className={`cursor-pointer tech-card !p-5 relative overflow-hidden group transition-all duration-300 ${
              selectedId === loc.id 
                ? 'border-emerald-500 shadow-[0_0_25px_rgba(16,185,129,0.15)] bg-emerald-500/5' 
                : 'hover:border-white/20'
            }`}
          >
            {/* Intensity Bar */}
            <div className={`absolute top-0 left-0 bottom-0 w-1 transition-all duration-500 ${
              isCrowded ? 'bg-red-500 shadow-[0_0_10px_#ef4444]' : 
              isMed ? 'bg-yellow-400 shadow-[0_0_10px_#fbbf24]' : 
              'bg-emerald-500 shadow-[0_0_10px_#10b981]'
            }`} />

            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="flex flex-col">
                <h3 className="tech-heading text-[13px] uppercase tracking-wider text-white group-hover:text-emerald-400 transition-colors">
                  {loc.name}
                </h3>
                <span className="text-[7px] font-black text-slate-600 uppercase tracking-[0.3em] mt-1">GRID COORDINATE {loc.id.slice(-4)}</span>
              </div>
              {loc.distance !== undefined && (
                <div className="flex items-center gap-1 bg-white/5 px-2 py-0.5 rounded text-[9px] font-black text-slate-400 italic">
                  {loc.distance.toFixed(1)} KM
                </div>
              )}
            </div>

            <div className="flex items-center gap-6 relative z-10">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg transition-colors ${
                  isCrowded ? 'bg-red-500/10 text-red-500' : 'bg-white/5 text-slate-500 group-hover:text-emerald-400'
                }`}>
                  <Activity size={14} className={isCrowded ? 'animate-pulse' : ''} />
                </div>
                <div className="flex flex-col">
                  <span className="tech-label text-slate-600 !text-[7px]">LOAD</span>
                  <span className={`text-[11px] font-black italic tracking-tighter ${
                    isCrowded ? 'text-red-500' : isMed ? 'text-yellow-400' : 'text-emerald-500'
                  }`}>
                    {Math.round(crowdRatio * 100)}%
                  </span>
                </div>
              </div>

              <div className="w-px h-8 bg-white/5 shrink-0" />

              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/5 rounded-lg text-slate-500 group-hover:text-emerald-400 transition-colors">
                  <Zap size={14} />
                </div>
                <div className="flex flex-col">
                  <span className="tech-label text-slate-600 !text-[7px]">NODES</span>
                  <span className={`text-[11px] font-black text-white italic tracking-tighter ${isFull ? 'opacity-30' : ''}`}>
                    {loc.parking} FREE
                  </span>
                </div>
              </div>

              <div className="flex-1" />
              
              <div className="opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 transition-transform">
                <ChevronRight size={16} className="text-emerald-500" />
              </div>
            </div>
            
            {/* Hover subtle glow */}
            <div className="absolute inset-0 bg-emerald-500/[0.02] opacity-0 group-hover:opacity-100 transition-opacity" />
          </motion.div>
        );
      })}
    </div>
  );
}

