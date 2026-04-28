import React, { useState } from 'react';
import { GridNode } from '../types';
import { db, auth } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';
import { collection, addDoc, updateDoc, doc, Timestamp } from 'firebase/firestore';
import { TIME_SLOTS } from '../constants';
import { Calendar, Clock, CheckCircle2, ChevronRight, X, Activity, TrendingUp, TrendingDown, Minus, MapPin, ShieldCheck, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { getPredictedCrowd } from '../utils/geo';

interface Props {
  location: GridNode;
  distance?: number;
  onClose: () => void;
  onBookingSuccess: () => void;
}

export default function BookingPanel({ location, distance, onClose, onBookingSuccess }: Props) {
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [step, setStep] = useState(1);

  const handleBooking = async () => {
    if (!selectedSlot || location.parking <= 0 || !auth.currentUser) return;
    
    setIsBooking(true);
    try {
      const bookingData = {
        locationId: location.id,
        locationName: location.name,
        userId: auth.currentUser.uid,
        timeSlot: selectedSlot,
        bookedAt: Timestamp.now(),
        status: 'active'
      };

      try {
        await addDoc(collection(db, 'bookings'), bookingData);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'bookings');
      }

      try {
        await updateDoc(doc(db, 'locations', location.id), {
          parking: Math.max(0, location.parking - 1)
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `locations/${location.id}`);
      }

      setStep(3);
      onBookingSuccess();
      setTimeout(() => {
        onClose();
      }, 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="relative z-10 flex-1 flex flex-col">
        {step === 1 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="tech-heading text-lg leading-none mb-1">NODE RESERVATION</h3>
                <p className="tech-label text-[7px] tracking-[0.3em] opacity-40 uppercase">Awaiting Protocol Configuration</p>
              </div>
              <div className="p-2.5 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                <Calendar size={18} className="text-emerald-500" />
              </div>
            </div>
            
            <div className="tech-card !p-4 border-l-2 border-l-emerald-500 bg-emerald-500/[0.02]">
              <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-black text-white uppercase tracking-wider">{location.name}</span>
                {distance && (
                  <div className="flex items-center gap-1.5 bg-emerald-500/10 px-2 py-0.5 rounded text-emerald-400">
                    <span className="text-[9px] font-black italic">{distance.toFixed(1)} KM</span>
                  </div>
                )}
              </div>
              <div className="text-[8px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                 <MapPin size={8} /> Sector 4.2 Alpha Grid
              </div>
            </div>

            {/* Live Telemetry Card */}
            {(() => {
              const { current, trendStatus } = getPredictedCrowd(location.crowd, location.capacity);
              const percentage = Math.round((current / location.capacity) * 100);
              return (
                <div className="tech-card !p-5 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-3xl opacity-20 -translate-y-16 translate-x-16" />
                  <div className="flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border transition-colors ${
                        percentage > 80 ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                      }`}>
                        <Activity size={24} className={percentage > 80 ? 'animate-pulse' : ''} />
                      </div>
                      <div>
                        <div className="tech-label text-slate-600 !text-[7px]">LIVE NODE LOAD</div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xl font-black italic ${
                            percentage > 80 ? 'text-red-500' : 'text-white'
                          }`}>
                            {percentage}%
                          </span>
                          {trendStatus === 'rising' ? <TrendingUp size={12} className="text-red-500" /> : 
                           trendStatus === 'falling' ? <TrendingDown size={12} className="text-emerald-500" /> : 
                           <Minus size={12} className="text-slate-700" />}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                       <div className="tech-label text-slate-600 !text-[7px]">SIGNAL</div>
                       <div className={`text-[10px] font-black uppercase tracking-widest ${
                         percentage > 80 ? 'text-red-600' : 'text-emerald-500'
                       }`}>
                         {percentage > 80 ? 'CRITICAL' : 'OPTIMAL'}
                       </div>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/5 flex justify-between items-center">
                    <span className="tech-label text-slate-600 !text-[7px]">PARKING NODES</span>
                    <span className="text-[11px] font-black text-emerald-500 italic">
                      {location.parking} FREE
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em]">Select Window</span>
                <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">Available Now</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    onClick={() => setSelectedSlot(slot)}
                    className={`tech-card !py-4 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative overflow-hidden group ${
                      selectedSlot === slot
                        ? 'border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.15)] bg-emerald-500/5 text-white'
                        : 'text-slate-500 hover:border-white/10'
                    }`}
                  >
                    {selectedSlot === slot && <div className="absolute top-0 left-0 w-full h-[2px] bg-emerald-500 shadow-[0_0_10px_#10b981]" />}
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <button
              disabled={!selectedSlot || location.parking <= 0}
              onClick={() => setStep(2)}
              className="w-full tech-button-primary !py-5 mt-6 flex items-center justify-center gap-3 group"
            >
              INITIALIZE PROTOCOL <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        )}

        {step === 2 && (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-8"
          >
            <div className="text-center">
              <div className="w-16 h-16 bg-white/5 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/10 group">
                <ShieldCheck size={32} className="text-emerald-500 group-hover:rotate-12 transition-transform" />
              </div>
              <h3 className="tech-heading text-lg mb-1">VERIFY COMMITMENT</h3>
              <p className="tech-label text-[8px] opacity-40 uppercase tracking-widest leading-relaxed">Neural pre-allocation check in sequence.</p>
            </div>

            <div className="space-y-3">
              <div className="tech-card !p-5 flex justify-between items-center relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500/50" />
                <span className="tech-label text-slate-500 !text-[8px]">TARGET NODE</span>
                <span className="font-black text-white text-[11px] uppercase italic tracking-wider">{location.name}</span>
              </div>
              <div className="tech-card !p-5 flex justify-between items-center relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500/50" />
                <span className="tech-label text-slate-500 !text-[8px]">WINDOW SLOT</span>
                <span className="font-black text-blue-400 text-[11px] uppercase tracking-widest">{selectedSlot}</span>
              </div>
            </div>

            <div className="flex gap-3 pt-6 pb-20">
              <button
                onClick={() => setStep(1)}
                className="flex-1 tech-button-secondary !py-4"
                disabled={isBooking}
              >
                ABORT
              </button>
              <button
                onClick={handleBooking}
                disabled={isBooking}
                className="flex-[2] tech-button-primary !py-4 flex items-center justify-center gap-3"
              >
                {isBooking ? (
                  <>
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                       <Zap size={14} className="text-white" />
                    </motion.div>
                    ENCRYPTING...
                  </>
                ) : (
                  <>COMMIT RESERVATION <Zap size={14} /></>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex-1 flex flex-col items-center justify-center text-center space-y-8"
          >
            <div className="relative">
              <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full" />
              <div className="text-white w-24 h-24 rounded-[32px] bg-emerald-600 flex items-center justify-center mx-auto shadow-[0_20px_40px_rgba(16,185,129,0.3)] relative z-10 border border-white/20">
                <CheckCircle2 size={48} />
              </div>
            </div>
            
            <div>
              <h3 className="tech-heading text-2xl mb-2">ACCESS GRANTED</h3>
              <p className="tech-label text-[8px] opacity-40 uppercase tracking-[0.4em]">Protocol Success: Node Secured</p>
            </div>

            <div className="tech-card !p-6 w-full relative group">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-6 bg-white/10 -translate-y-6" />
              <p className="tech-label text-slate-600 !text-[7px] mb-2">TELEMETRY SYNCED TO</p>
              <p className="font-black text-emerald-400 text-lg uppercase tracking-tight mb-1">{location.name}</p>
              <p className="text-[10px] font-black text-white italic tracking-widest">{selectedSlot}</p>
            </div>

            <div className="pt-12">
               <motion.div 
                 animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }}
                 transition={{ repeat: Infinity, duration: 2 }}
                 className="w-1.5 h-1.5 bg-emerald-500 rounded-full mx-auto"
               />
               <p className="text-[7px] font-black text-slate-600 uppercase tracking-[0.4em] mt-4 uppercase">Closing Bridge...</p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
