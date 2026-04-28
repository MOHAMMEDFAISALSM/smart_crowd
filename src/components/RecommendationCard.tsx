import React, { useState } from 'react';
import { GridNode } from '../types';
import { Star, Zap, Info, TrendingUp, TrendingDown, Minus, ThumbsUp, ThumbsDown, Check, AlertCircle } from 'lucide-react';
import { getPredictedCrowd } from '../utils/geo';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, updateDoc, doc, Timestamp } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

interface Props {
  location: GridNode & { distance?: number; score?: number };
  onSelect: () => void;
}

export default function RecommendationCard({ location, onSelect }: Props) {
  const { current, trend, predicted30, peak, peakTime, trendStatus, isWeekend, isEvent } = getPredictedCrowd(location.crowd, location.capacity);
  const [feedback, setFeedback] = useState<'pos' | 'neg' | null>(null);
  const [reporting, setReporting] = useState(false);

  const isRecentlyUpdated = location.lastUpdated && 
    (Timestamp.now().seconds - location.lastUpdated.seconds) < 60;

  const handleFeedback = async (accuracy: 'pos' | 'neg') => {
    if (!auth.currentUser) return;
    setFeedback(accuracy);
    try {
      await addDoc(collection(db, 'feedback'), {
        locationId: location.id,
        userId: auth.currentUser.uid,
        accuracy,
        timestamp: Timestamp.now()
      });
    } catch (err) {
      console.error("Feedback error", err);
    }
  };

  const handleReportCrowd = async (adjustment: number) => {
    if (!auth.currentUser || reporting) return;
    setReporting(true);
    try {
      const newCrowd = Math.max(0, Math.min(location.capacity, location.crowd + adjustment));
      await updateDoc(doc(db, 'locations', location.id), {
        crowd: newCrowd,
        lastUpdated: Timestamp.now()
      });
      setFeedback('pos');
    } catch (err) {
      console.error("Crowd reporting error", err);
    } finally {
      setReporting(false);
    }
  };

  const handleReportParking = async (adjustment: number) => {
    if (!auth.currentUser || reporting) return;
    setReporting(true);
    try {
      const newParking = Math.max(0, location.parking + adjustment);
      await updateDoc(doc(db, 'locations', location.id), {
        parking: newParking,
        lastUpdated: Timestamp.now()
      });
      setFeedback('pos');
    } catch (err) {
      console.error("Parking reporting error", err);
    } finally {
      setReporting(false);
    }
  };
  
  return (
    <motion.div 
      key={location.id}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-blue-600/10 border border-blue-500/30 rounded-2xl p-5 text-white shadow-xl relative overflow-hidden backdrop-blur-sm"
    >
      {(isWeekend || isEvent) && (
        <div className="absolute top-0 right-0 p-2 z-20 flex gap-2">
          {isWeekend && <span className="bg-yellow-500/20 text-yellow-500 text-[8px] font-black px-2 py-0.5 rounded border border-yellow-500/30 uppercase tracking-tighter">Weekend</span>}
          {isEvent && <span className="bg-purple-500/20 text-purple-500 text-[8px] font-black px-2 py-0.5 rounded border border-purple-500/30 uppercase tracking-tighter">Event Season</span>}
        </div>
      )}
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-2">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">Intelligence Node</label>
            {isRecentlyUpdated && (
              <div className="flex items-center gap-1 text-[8px] text-emerald-400 font-bold uppercase tracking-widest animate-pulse">
                <AlertCircle size={10} /> Live Community Sync
              </div>
            )}
          </div>
          <div className={`flex items-center gap-1 text-[8px] font-black uppercase px-2 py-0.5 rounded ${
            trendStatus === 'rising' ? 'bg-red-500/20 text-red-400' : 
            trendStatus === 'falling' ? 'bg-green-500/20 text-green-400' : 
            'bg-slate-500/20 text-slate-400'
          }`}>
            {trendStatus === 'rising' ? <TrendingUp size={10} /> : 
             trendStatus === 'falling' ? <TrendingDown size={10} /> : 
             <Minus size={10} />}
            {trendStatus}
          </div>
        </div>
        <h2 className="text-xl font-bold mb-4 italic tracking-wide">{location.name}</h2>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mb-1 font-mono">Crowd Density</div>
            <div className={`text-lg font-bold flex items-baseline gap-2 ${current / location.capacity > 0.8 ? 'text-red-400' : 'text-green-400'}`}>
              {current / location.capacity > 0.8 ? 'High' : 'Optimal'}
              <span className="text-[10px] opacity-60">({Math.round((current / location.capacity) * 100)}%)</span>
            </div>
          </div>
          <div>
            <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mb-1 font-mono">Parking Slots</div>
            <div className={`text-lg font-bold ${location.parking < 5 ? 'text-red-400' : 'text-blue-400'}`}>
              {location.parking} <span className="text-[10px] opacity-60 uppercase">Free</span>
            </div>
          </div>
        </div>

        <div className="mb-6 p-3 bg-white/5 rounded-xl border border-white/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Prediction Confidence</span>
            <Zap size={12} className="text-blue-500" />
          </div>
          <div className="text-xs font-bold text-white flex justify-between items-center">
            <span>Peak {peak}</span>
            <span className="text-blue-400">@ {peakTime}</span>
          </div>
        </div>

        <div className="bg-slate-950/40 rounded-xl p-3 mb-6 border border-white/5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Report Real-time Status</span>
            <Info size={10} className="text-slate-600" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="block text-[8px] text-slate-600 font-bold uppercase tracking-tighter">Crowd</span>
              <div className="flex gap-1">
                <button 
                  onClick={() => handleReportCrowd(10)}
                  disabled={reporting}
                  className="flex-1 py-1 rounded bg-red-500/10 hover:bg-red-500/30 text-[8px] font-bold text-red-400 uppercase transition-colors"
                >
                  Heavy
                </button>
                <button 
                  onClick={() => handleReportCrowd(-10)}
                  disabled={reporting}
                  className="flex-1 py-1 rounded bg-green-500/10 hover:bg-green-500/30 text-[8px] font-bold text-green-400 uppercase transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
            
            <div className="space-y-2">
              <span className="block text-[8px] text-slate-600 font-bold uppercase tracking-tighter">Parking</span>
              <div className="flex gap-1">
                <button 
                  onClick={() => handleReportParking(-1)}
                  disabled={reporting}
                  className="flex-1 py-1 rounded bg-red-500/10 hover:bg-red-500/30 text-[8px] font-bold text-red-400 uppercase transition-colors"
                >
                  Full
                </button>
                <button 
                  onClick={() => handleReportParking(1)}
                  disabled={reporting}
                  className="flex-1 py-1 rounded bg-blue-500/10 hover:bg-blue-500/30 text-[8px] font-bold text-blue-400 uppercase transition-colors"
                >
                  Avail
                </button>
              </div>
            </div>
          </div>
        </div>

        <button 
          onClick={onSelect}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold text-xs uppercase tracking-widest hover:bg-blue-500 transition-colors shadow-lg shadow-blue-900/20"
        >
          Initialize Booking
        </button>
      </div>
    </motion.div>

  );
}
