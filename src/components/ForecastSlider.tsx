import React from 'react';
import { motion } from 'motion/react';
import { Clock, Zap, ChevronRight, Play } from 'lucide-react';

interface Props {
  value: number;
  onChange: (val: number) => void;
}

export default function ForecastSlider({ value, onChange }: Props) {
  const getLabel = (offset: number) => {
    if (offset === 0) return "NOW (LIVE)";
    return `+${offset} HOURS`;
  };

  const getTimeLabel = (offset: number) => {
    const date = new Date();
    date.setHours(date.getHours() + offset);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <motion.div 
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[1000] w-[90%] max-w-xl"
    >
      <div className="bg-slate-950/90 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl shadow-black/50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Zap size={14} className="text-orange-500 animate-pulse" />
            <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Neural Forecast Engine</h3>
          </div>
          <div className="px-2 py-0.5 bg-orange-500/10 border border-orange-500/20 rounded text-[9px] font-black text-orange-500 italic">
            PREDICTIVE ALPHA
          </div>
        </div>

        <div className="space-y-4">
          <div className="relative h-12 flex items-center">
            <input 
              type="range" 
              min="0" 
              max="6" 
              step="1"
              value={value}
              onChange={(e) => onChange(parseInt(e.target.value))}
              className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-orange-500"
            />
            
            <div className="absolute top-8 w-full flex justify-between px-1">
              {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                <div key={h} className="flex flex-col items-center">
                  <div className={`w-0.5 h-1 ${value === h ? 'bg-orange-500' : 'bg-white/20'} mb-1`} />
                  <span className={`text-[7px] font-black ${value === h ? 'text-orange-500' : 'text-slate-600'}`}>
                    {h}H
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/5 pt-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center border border-orange-500/20">
                <Clock size={14} className="text-orange-500" />
              </div>
              <div className="flex flex-col">
                <span className="text-[7px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Target Window</span>
                <span className="text-xs font-black text-white leading-none italic">{getTimeLabel(value)}</span>
              </div>
            </div>

            <div className="flex flex-col text-right">
              <span className="text-[7px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Grid Confidence</span>
              <span className="text-[10px] text-emerald-500 font-black">94.2% SYNC</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
