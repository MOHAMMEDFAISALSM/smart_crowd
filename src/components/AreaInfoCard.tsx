import React from 'react';
import { AreaDetail } from '../types';
import { MapPin, TrendingUp, Calendar, Info, X } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  area: AreaDetail;
  onClose: () => void;
}

export default function AreaInfoCard({ area, onClose }: Props) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="bg-slate-900/95 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
    >
      <div className="p-4 border-b border-white/5 flex items-center justify-between bg-blue-500/10">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-500/20 rounded-lg">
            <Info size={14} className="text-blue-400" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-tight">{area.name}</h3>
            <p className="text-[10px] text-blue-400/70 font-bold uppercase tracking-widest">Regional Intelligence</p>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="p-1.5 hover:bg-white/5 rounded-full text-slate-500 hover:text-white transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      <div className="p-4 space-y-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={12} className="text-emerald-400" />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Activity Patterns</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed bg-white/5 p-2 rounded-lg border border-white/5">
            {area.crowdPattern}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <MapPin size={12} className="text-blue-400" />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Contextual Landmarks</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {area.popularSpots.map((spot, i) => (
              <span key={i} className="px-2 py-1 bg-slate-800 rounded-md text-[10px] text-slate-400 font-medium">
                {spot}
              </span>
            ))}
          </div>
        </div>

        {area.events.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Calendar size={12} className="text-purple-400" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Events</span>
            </div>
            <div className="space-y-1.5">
              {area.events.map((event, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-slate-300 bg-purple-500/5 p-2 rounded-lg border border-purple-500/10">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse shrink-0" />
                  {event}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
