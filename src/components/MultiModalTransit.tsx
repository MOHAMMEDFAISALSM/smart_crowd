import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Train, Bus, Clock, MapPin, ArrowRight, Info, AlertCircle, ChevronRight, Zap, Navigation } from 'lucide-react';
import { METRO_LINES, METRO_STATIONS, BUS_ROUTES } from '../transit_data';
import { GridNode, UserLocation } from '../types';
import TripOrchestrator from './TripOrchestrator';

interface Props {
  userLocation: UserLocation | null;
  destination: GridNode | null;
  locations: GridNode[];
}

export default function MultiModalTransit({ userLocation, destination, locations }: Props) {
  const [activeMode, setActiveMode] = React.useState<'metro' | 'bus' | 'orchestrator'>('orchestrator');

  React.useEffect(() => {
    if (destination) {
      setActiveMode('orchestrator');
    }
  }, [destination]);

  return (
    <div className="h-full flex flex-col">
      <div className="mb-6 p-4 bg-emerald-500/5 rounded-2xl border border-white/5 relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              <Train size={20} className="text-white" />
            </div>
            <div>
              <h3 className="tech-heading text-lg leading-none mb-1">Transit Network</h3>
              <p className="tech-label text-[7px] tracking-[0.3em] opacity-60">Neural Alternate Routing</p>
            </div>
          </div>
          
          <div className="flex bg-white/5 rounded-xl p-1 border border-white/5 overflow-x-auto scrollbar-hide shrink-0">
            <button 
              onClick={() => setActiveMode('orchestrator')}
              className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all shrink-0 ${activeMode === 'orchestrator' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-500 hover:text-slate-300'}`}
            >
              TRIP AI
            </button>
            <button 
              onClick={() => setActiveMode('metro')}
              className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all shrink-0 ${activeMode === 'metro' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-500 hover:text-slate-300'}`}
            >
              METRO
            </button>
            <button 
              onClick={() => setActiveMode('bus')}
              className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all shrink-0 ${activeMode === 'bus' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-500 hover:text-slate-300'}`}
            >
              BUS
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pb-20">
        {activeMode === 'orchestrator' ? (
          <TripOrchestrator userLocation={userLocation} destination={destination} locations={locations} />
        ) : activeMode === 'metro' ? (
          <div className="space-y-8">
            {METRO_LINES.map(line => (
              <div key={line.id} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: line.color }} />
                    <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">{line.name}</span>
                  </div>
                  <span className="text-[8px] font-bold text-slate-600 uppercase tracking-widest leading-none">Status: Operational</span>
                </div>
                
                <div className="space-y-3">
                  {line.stations.slice(0, 5).map((sid, idx) => {
                    const station = METRO_STATIONS.find(s => s.id === sid);
                    if (!station) return null;
                    return (
                      <div key={sid} className="flex items-center gap-4 group">
                        <div className="relative flex flex-col items-center">
                          <div className={`w-2.5 h-2.5 rounded-full border-2 border-[#050505] z-10`} style={{ backgroundColor: line.color }} />
                          {idx !== 4 && <div className="absolute top-2 w-[1px] h-12 bg-white/5 group-hover:bg-emerald-500/30 transition-colors" />}
                        </div>
                        <div className="flex-1 tech-card !p-4 hover:border-emerald-500/30 transition-all cursor-pointer group/item overflow-hidden relative">
                          <div className="absolute inset-0 bg-emerald-500/5 translate-x-full group-hover/item:translate-x-0 transition-transform duration-500" />
                          <div className="flex items-center justify-between relative z-10">
                            <span className="text-xs font-black text-white group-hover/item:text-emerald-400 transition-colors uppercase truncate">{station.name}</span>
                            <div className="flex items-center gap-2">
                              <Zap size={10} className="text-emerald-500 animate-pulse" />
                              <span className="text-[9px] font-black text-emerald-500 italic">4M</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <button className="w-full tech-button-secondary !py-3 flex items-center justify-center gap-2">
                    FULL LINE TELEMETRY <ChevronRight size={10} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {BUS_ROUTES.map(route => (
              <div key={route.id} className="tech-card !p-5 hover:border-emerald-500/30 transition-all group overflow-hidden relative">
                <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 blur-3xl rounded-full translate-x-12 -translate-y-12" />
                
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 text-[11px] font-black rounded-lg border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]">
                        {route.id}
                      </span>
                      <div>
                        <span className="text-xs font-black text-white group-hover:text-emerald-400 transition-colors uppercase leading-none">{route.name}</span>
                        <p className="text-[7px] text-slate-600 font-bold uppercase tracking-widest mt-1">Symmetry Analysis Active</p>
                      </div>
                    </div>
                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{route.type}</span>
                  </div>
                  
                  <div className="flex items-center gap-3 mb-5">
                    <div className="flex-1 h-px bg-white/5" />
                    <div className="text-[8px] text-slate-600 font-black tracking-[0.2em] uppercase shrink-0">Corridor Signal</div>
                    <div className="flex-1 h-px bg-white/5" />
                  </div>

                  <div className="flex items-center gap-3 mb-6">
                    <div className="flex-1 flex gap-2 overflow-hidden items-center">
                      {route.stops.slice(0, 2).map((stop, i) => (
                        <React.Fragment key={i}>
                          <span className="text-[9px] text-slate-400 font-bold uppercase truncate max-w-[80px]">{stop}</span>
                          {i === 0 && <ArrowRight size={10} className="text-slate-800 shrink-0" />}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/5">
                      <div className="flex items-center gap-2">
                        <Clock size={12} className="text-emerald-500 animate-pulse" />
                        <span className="text-[9px] font-black text-white italic tracking-widest uppercase">12m GAP</span>
                      </div>
                      <button className="text-[9px] font-black text-emerald-400 uppercase flex items-center gap-1 group/btn">
                        TRACK LIVE <Zap size={10} className="group-hover/btn:translate-x-1 transition-transform" />
                      </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 p-5 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-emerald-500/10 pointer-events-none blur-3xl opacity-20" />
          <div className="flex items-start gap-4 relative z-10">
            <div className="p-2.5 bg-emerald-500/20 rounded-xl mt-1 border border-emerald-500/30">
              <Zap size={18} className="text-emerald-400" />
            </div>
            <div className="space-y-2">
              <h4 className="tech-label text-white !text-[9px]">AI Mobility Insight</h4>
              <p className="text-[9px] text-slate-500 leading-relaxed italic uppercase font-bold tracking-tight text-slate-400">
                Mount Road density exceeded 80%. Metro Blue Line sync confirmed 22m efficiency gain for North-bound transit.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

