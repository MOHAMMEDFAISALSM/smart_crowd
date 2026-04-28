import React, { useState } from 'react';
import { AppNotification, NotificationSettings } from '../types';
import { Bell, Settings, X, Trash2, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  notifications: AppNotification[];
  settings: NotificationSettings;
  onUpdateSettings: (settings: NotificationSettings) => void;
  onClearNotifications: () => void;
  onMarkAsRead: (id: string) => void;
}

export default function NotificationCenter({ 
  notifications, 
  settings, 
  onUpdateSettings, 
  onClearNotifications,
  onMarkAsRead
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-400 hover:text-white hover:border-slate-500 transition-all"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[8px] font-black rounded-full flex items-center justify-center animate-bounce">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute top-full right-0 mt-2 w-72 sm:w-80 bg-slate-900 border border-slate-700 rounded-2xl shadow-3xl z-50 overflow-hidden flex flex-col origin-top-right"
            style={{ maxHeight: '80vh' }}
          >
            <div className="p-4 border-b border-white/5 bg-slate-950/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell size={14} className="text-blue-400" />
                <h3 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Live Intelligence Feed</h3>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setShowSettings(!showSettings)}
                  className={`p-1.5 rounded-md transition-colors ${showSettings ? 'bg-blue-500/20 text-blue-400' : 'text-slate-500 hover:text-white'}`}
                >
                  <Settings size={14} />
                </button>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-white transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {showSettings ? (
                <div className="p-5 space-y-6 bg-slate-950/20">
                  <div>
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-3">Protocol Authorization</label>
                    <div className="flex items-center justify-between p-3 bg-slate-800/40 rounded-xl border border-white/5">
                      <div className="flex items-center gap-3">
                        <ShieldCheck size={16} className={settings.notificationsEnabled ? "text-emerald-400" : "text-slate-600"} />
                        <span className="text-[10px] font-bold text-slate-300">Push Notifications</span>
                      </div>
                      <button 
                        onClick={() => onUpdateSettings({ ...settings, notificationsEnabled: !settings.notificationsEnabled })}
                        className={`w-8 h-4 rounded-full transition-all relative ${settings.notificationsEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
                      >
                        <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${settings.notificationsEnabled ? 'left-4.5' : 'left-0.5'}`} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-3 italic">
                      Critical Threshold: <span className="text-blue-400">{settings.parkingThreshold} Slots</span>
                    </label>
                    <input 
                      type="range" 
                      min="1" 
                      max="50" 
                      value={settings.parkingThreshold}
                      onChange={(e) => onUpdateSettings({ ...settings, parkingThreshold: parseInt(e.target.value) })}
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                    <div className="flex justify-between mt-2">
                      <span className="text-[8px] font-bold text-slate-600">MIN (1)</span>
                      <span className="text-[8px] font-bold text-slate-600">MAX (50)</span>
                    </div>
                    <p className="mt-4 text-[8px] text-slate-500 uppercase tracking-widest leading-loose font-medium italic">
                      Trigger an emergency alert when availability drops below this synchronization point.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-2 space-y-2">
                  {notifications.length === 0 ? (
                    <div className="py-12 text-center">
                      <div className="w-12 h-12 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-4 opacity-50">
                        <CheckCircle2 size={24} className="text-slate-600" />
                      </div>
                      <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">No Alerts in Feed</p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <motion.div 
                        key={n.id}
                        layout
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`p-3 rounded-xl border transition-all ${
                          n.read ? 'bg-slate-800/30 border-white/5 opacity-60' : 'bg-red-500/10 border-red-500/20 shadow-lg shadow-red-900/5'
                        }`}
                        onClick={() => onMarkAsRead(n.id)}
                      >
                        <div className="flex gap-3">
                          <div className={`shrink-0 mt-1 ${n.read ? 'text-slate-500' : 'text-red-400'}`}>
                            <AlertTriangle size={14} />
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-white italic tracking-tight leading-tight mb-1">
                              {n.message}
                            </p>
                            <div className="flex items-center gap-2">
                              <span className="text-[8px] font-bold text-slate-500 uppercase">
                                {new Date(n.timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {!n.read && (
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              )}
            </div>

            {!showSettings && notifications.length > 0 && (
              <div className="p-3 border-t border-white/5 bg-slate-950/30">
                <button 
                  onClick={onClearNotifications}
                  className="w-full py-2 flex items-center justify-center gap-2 text-[9px] font-black text-slate-500 hover:text-white uppercase tracking-widest transition-colors"
                >
                  <Trash2 size={12} />
                  Purge Data Feed
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
