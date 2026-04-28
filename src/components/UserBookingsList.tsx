import React, { useEffect, useState } from 'react';
import { db, auth } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';
import { collection, query, where, onSnapshot, orderBy, Timestamp } from 'firebase/firestore';
import { Booking } from '../types';
import { Calendar, Clock, MapPin, Hash, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  onSelectLocation: (id: string) => void;
}

export default function UserBookingsList({ onSelectLocation }: Props) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'bookings'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('bookedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Booking));
      setBookings(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'bookings');
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Active Reservations</h3>
        <span className="bg-blue-500/20 text-blue-400 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter">
          {bookings.length} Node{bookings.length !== 1 && 's'}
        </span>
      </div>

      <AnimatePresence mode="popLayout">
        {bookings.length > 0 ? (
          bookings.map((booking, idx) => (
            <motion.div
              key={booking.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-slate-950 border border-white/5 rounded-xl p-4 group hover:border-blue-500/30 transition-all cursor-pointer"
              onClick={() => onSelectLocation(booking.locationId)}
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2 text-blue-400">
                  <CheckCircle2 size={12} />
                  <span className="text-[9px] font-black uppercase tracking-widest">Protocol Secured</span>
                </div>
                <div className="text-[8px] text-slate-600 font-bold uppercase tabular-nums">
                  {booking.bookedAt?.toDate().toLocaleDateString()}
                </div>
              </div>

              <h4 className="text-sm font-bold text-white italic mb-3 group-hover:text-blue-400 transition-colors">
                {booking.locationName || 'Unknown Site'}
              </h4>

              <div className="flex justify-between items-end mt-4">
                <div className="flex gap-2">
                  <div className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 p-2 rounded-lg">
                    <Clock size={12} className="text-blue-400" />
                    <span className="text-[9px] text-blue-300 font-bold tabular-nums uppercase">{booking.timeSlot.split(' - ')[0]}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/5 p-2 rounded-lg">
                    <Hash size={12} className="text-slate-500" />
                    <span className="text-[9px] text-slate-300 font-bold uppercase tracking-tighter">Slot #{(booking.id?.slice(-4) || '....').toUpperCase()}</span>
                  </div>
                </div>
                <button 
                  className="bg-blue-600 text-white text-[8px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg hover:bg-blue-500 transition-all shadow-lg shadow-blue-900/20"
                >
                  Bridge Node
                </button>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="py-12 text-center border-2 border-dashed border-slate-800 rounded-2xl opacity-40">
            <Calendar size={32} className="mx-auto text-slate-600 mb-4" />
            <p className="text-[9px] text-slate-500 uppercase font-black tracking-widest leading-loose">
              No active reservations<br/>in local grid history
            </p>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
