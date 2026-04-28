import React from 'react';
import { collection, query, onSnapshot, addDoc, serverTimestamp, setDoc, doc, updateDoc, arrayUnion, increment, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, MapPin, ShieldAlert, Droplets, Ban, Construction, Info, X, Send, ThumbsUp, ThumbsDown, Trash2, Award, Zap } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useReputation } from '../hooks/useReputation';

interface LiveAlert {
  id: string;
  type: 'accident' | 'roadblock' | 'waterlogging' | 'heavy_traffic' | 'construction';
  description: string;
  lat: number;
  lng: number;
  userId: string;
  userEmail: string;
  timestamp: any;
  expiresAt: any;
  upvotes: number;
  downvotes: number;
  votedUsers: string[];
}

const ALERT_TYPES = [
  { id: 'accident', label: 'Accident', icon: ShieldAlert, color: 'text-red-500', bg: 'bg-red-500/10' },
  { id: 'roadblock', label: 'Roadblock', icon: Ban, color: 'text-orange-500', bg: 'bg-orange-500/10' },
  { id: 'waterlogging', label: 'Waterlogging', icon: Droplets, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  { id: 'heavy_traffic', label: 'Heavy Traffic', icon: AlertTriangle, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  { id: 'construction', label: 'Construction', icon: Construction, color: 'text-purple-500', bg: 'bg-purple-500/10' },
] as const;

export default function LiveAlertsSystem() {
  const [user] = useAuthState(auth);
  const { profile, awardPoints } = useReputation(user);
  const [alerts, setAlerts] = React.useState<LiveAlert[]>([]);
  const [isReporting, setIsReporting] = React.useState(false);
  const [selectedType, setSelectedType] = React.useState<typeof ALERT_TYPES[number]['id'] | null>(null);
  const [description, setDescription] = React.useState('');
  const [reportingLocation, setReportingLocation] = React.useState<{ lat: number, lng: number } | null>(null);

  React.useEffect(() => {
    const q = query(collection(db, 'alerts'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as LiveAlert[];
      
      // Filter out expired alerts locally (also should be handled by a cloud function or TTL, but let's do it here for UX)
      const now = Date.now();
      const activeAlerts = data.filter(a => {
        const expires = a.expiresAt?.toMillis ? a.expiresAt.toMillis() : 0;
        return expires > now;
      });
      
      setAlerts(activeAlerts);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'alerts');
    });
    return () => unsubscribe();
  }, []);

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedType || !reportingLocation) return;

    try {
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 2); // Alerts expire in 2 hours

      await addDoc(collection(db, 'alerts'), {
        type: selectedType,
        description,
        lat: reportingLocation.lat,
        lng: reportingLocation.lng,
        userId: user.uid,
        userEmail: user.email || 'Anonymous',
        timestamp: serverTimestamp(),
        expiresAt: expiresAt,
        upvotes: 0,
        downvotes: 0,
        votedUsers: []
      });

      // Award points for reporting
      await awardPoints(25, true);

      setIsReporting(false);
      setSelectedType(null);
      setDescription('');
      setReportingLocation(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'alerts');
    }
  };

  const handleVote = async (alertId: string, isUpvote: boolean) => {
    if (!user) return;
    const alert = alerts.find(a => a.id === alertId);
    if (!alert || alert.votedUsers.includes(user.uid)) return;

    try {
      await updateDoc(doc(db, 'alerts', alertId), {
        votedUsers: arrayUnion(user.uid),
        [isUpvote ? 'upvotes' : 'downvotes']: increment(1)
      });

      // Reporter gets points for upvotes (this is still client-side but simple for now)
      // Actually we can't easily award the other user if we are the voter in these rules
      // So let's just award the voter a tiny bit of points for participating
      await awardPoints(2);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `alerts/${alertId}`);
    }
  };

  const handleDelete = async (alertId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'alerts', alertId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `alerts/${alertId}`);
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      <div className="z-[999]">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            if (!user) {
              alert('Please sign in to report incidents');
              return;
            }
            setIsReporting(true);
            // Get current user location for reporting (simplified for this demo)
            if ("geolocation" in navigator) {
              navigator.geolocation.getCurrentPosition((pos) => {
                setReportingLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
              });
            }
          }}
          className="flex items-center gap-2 px-4 py-3 bg-red-600 text-white rounded-full shadow-[0_0_20px_rgba(220,38,38,0.4)] font-bold uppercase text-xs tracking-widest border border-red-500/50 transition-all hover:bg-red-500"
        >
          <AlertTriangle size={18} className="animate-pulse" />
          <span>Live Alert</span>
        </motion.button>
      </div>

      {/* Reporting Modal */}
      <AnimatePresence>
        {isReporting && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-slate-900 border border-white/10 rounded-3xl overflow-hidden max-w-md w-full shadow-2xl"
            >
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-red-500/10">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-500/20 rounded-xl">
                    <ShieldAlert className="text-red-400" size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white uppercase tracking-tight">Report Incident</h3>
                    <p className="text-[10px] text-red-400/70 font-bold uppercase tracking-widest">Community Real-Time Data</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsReporting(false)}
                  className="p-2 hover:bg-red-500/20 rounded-full transition-colors text-white/50 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleReport} className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-3">
                  {ALERT_TYPES.map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setSelectedType(type.id)}
                      className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${
                        selectedType === type.id 
                          ? `bg-white/5 border-white/20 shadow-xl scale-105` 
                          : 'bg-white/5 border-transparent hover:bg-white/10 hover:border-white/5'
                      }`}
                    >
                      <type.icon className={selectedType === type.id ? type.color : 'text-slate-500'} size={24} />
                      <span className={`text-[10px] font-bold uppercase tracking-tight ${selectedType === type.id ? 'text-white' : 'text-slate-500'}`}>
                        {type.label}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 block">Description (Optional)</label>
                    <textarea 
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="E.g. Left lane blocked by water"
                      className="w-full bg-slate-800 border border-white/5 rounded-2xl p-4 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-red-500/50 resize-none h-24"
                    />
                  </div>

                  <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl flex items-center gap-3">
                    <MapPin size={18} className="text-blue-400" />
                    <div className="flex-1">
                      <span className="text-[10px] font-bold text-blue-400 uppercase block">Location Locked</span>
                      <span className="text-[11px] text-slate-500">Current GPS Coordinates Detected</span>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!selectedType}
                  className="w-full py-4 bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:hover:bg-red-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs transition-all shadow-[0_10px_20px_rgba(220,38,38,0.2)] flex items-center justify-center gap-2"
                >
                  <Send size={16} />
                  <span>Transmit Report</span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Alerts List (Simplified preview on dashboard) */}
      <div className="fixed top-40 right-6 z-[990] w-64 pointer-events-none hidden md:block">
        <AnimatePresence>
          {alerts.length > 0 && alerts.slice(0, 3).map((alert, idx) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: idx * 0.1 }}
              className="mb-3 p-4 bg-slate-900/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-xl pointer-events-auto group"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  {ALERT_TYPES.find(t => t.id === alert.type) && React.createElement(ALERT_TYPES.find(t => t.id === alert.type)!.icon, { 
                    size: 14, 
                    className: ALERT_TYPES.find(t => t.id === alert.type)!.color 
                  })}
                  <span className="text-[10px] font-black text-white uppercase tracking-tight">Live: {alert.type.replace('_', ' ')}</span>
                </div>
                {user?.uid === alert.userId && (
                  <button onClick={() => handleDelete(alert.id)} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded-lg transition-all text-red-400">
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-2 line-clamp-2">{alert.description || 'No additional details provided.'}</p>
              
              <div className="mt-3 flex items-center justify-between pt-3 border-t border-white/5">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => handleVote(alert.id, true)}
                    disabled={user && alert.votedUsers.includes(user.uid)}
                    className={`flex items-center gap-1 text-[10px] font-bold ${alert.votedUsers.includes(user.uid) ? 'text-blue-400' : 'text-slate-500 hover:text-white'}`}
                  >
                    <ThumbsUp size={12} /> {alert.upvotes}
                  </button>
                  <button 
                    onClick={() => handleVote(alert.id, false)}
                    disabled={user && alert.votedUsers.includes(user.uid)}
                    className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-white"
                  >
                    <ThumbsDown size={12} /> {alert.downvotes}
                  </button>
                </div>
                <span className="text-[9px] text-slate-600 uppercase font-black tracking-tighter">Verified: {alert.upvotes > 2 ? 'High' : 'Normal'}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
