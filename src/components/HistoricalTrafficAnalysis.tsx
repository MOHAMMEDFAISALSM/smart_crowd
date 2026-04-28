import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { HISTORICAL_TRAFFIC_MAP, TIME_SLOTS, DAYS_OF_WEEK, AREA_DATA, POPULAR_AREAS } from '../constants';
import { motion } from 'motion/react';
import { BarChart3, Clock, Calendar, Info, MapPin } from 'lucide-react';

export default function HistoricalTrafficAnalysis() {
  const [selectedDay, setSelectedDay] = React.useState(DAYS_OF_WEEK[0]);
  const [selectedArea, setSelectedArea] = React.useState(POPULAR_AREAS[0]);

  const chartData = TIME_SLOTS.map((slot, index) => {
    const dataPoint: any = { time: slot.split(' - ')[0] };
    DAYS_OF_WEEK.forEach(day => {
      dataPoint[day] = HISTORICAL_TRAFFIC_MAP[day][index];
    });
    return dataPoint;
  });

  const currentDayData = chartData.map(d => ({
    time: d.time,
    multiplier: d[selectedDay]
  }));

  const getIntensityLabel = (val: number) => {
    if (val > 1.8) return { label: 'Extreme', color: 'text-red-400' };
    if (val > 1.4) return { label: 'Heavy', color: 'text-orange-400' };
    if (val > 1.0) return { label: 'Moderate', color: 'text-yellow-400' };
    return { label: 'Light', color: 'text-emerald-400' };
  };

  return (
    <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden shadow-2xl h-full flex flex-col">
      <div className="p-4 border-b border-white/5 bg-blue-500/5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-500/20 rounded-lg">
            <BarChart3 size={16} className="text-blue-400" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-tight">Chennai Historical Traffic</h3>
            <p className="text-[10px] text-blue-400/70 font-bold uppercase tracking-widest">Aggregated Mobility Intelligence</p>
          </div>
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto space-y-6">
        {/* Day Selector */}
        <div className="flex flex-wrap gap-2">
          {DAYS_OF_WEEK.map(day => (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border ${
                selectedDay === day 
                  ? 'bg-blue-500 text-white border-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.5)]' 
                  : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10'
              }`}
            >
              {day}
            </button>
          ))}
        </div>

        {/* Chart */}
        <div className="h-64 w-full bg-slate-800/30 rounded-xl p-2 border border-white/5">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis 
                dataKey="time" 
                stroke="#64748b" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false}
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false}
                domain={[0.5, 2.5]}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#0f172a', 
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  fontSize: '10px'
                }}
              />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
              <Line 
                type="monotone" 
                dataKey={selectedDay} 
                stroke="#3b82f6" 
                strokeWidth={3} 
                dot={{ fill: '#3b82f6', r: 4 }}
                activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                animationDuration={1500}
              />
              {/* Optional: Add a baseline or other days in faint color */}
              {DAYS_OF_WEEK.filter(d => d !== selectedDay).map((day, idx) => (
                <Line 
                  key={day}
                  type="monotone" 
                  dataKey={day} 
                  stroke="rgba(255,255,255,0.05)" 
                  strokeWidth={1} 
                  dot={false}
                  animationDuration={1500}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Stats Table */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <Clock size={12} className="text-slate-400" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Time Slot Intensity ({selectedDay})</span>
            </div>
            <div className="bg-white/5 rounded-xl border border-white/5 overflow-hidden">
              {TIME_SLOTS.map((slot, i) => {
                const val = HISTORICAL_TRAFFIC_MAP[selectedDay][i];
                const info = getIntensityLabel(val);
                return (
                  <div key={slot} className="flex items-center justify-between p-2 border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                    <span className="text-[10px] text-slate-400">{slot.split(' - ')[0]}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1 bg-slate-700 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${(val / 2.5) * 100}%` }}
                          className={`h-full ${val > 1.4 ? 'bg-red-400' : val > 1.0 ? 'bg-yellow-400' : 'bg-emerald-400'}`}
                        />
                      </div>
                      <span className={`text-[10px] font-bold min-w-[50px] text-right ${info.color}`}>{info.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
             <div className="flex items-center gap-2 mb-2">
              <MapPin size={12} className="text-slate-400" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Neighborhood Micro-Patterns</span>
            </div>
            
            <div className="bg-slate-800/50 rounded-xl border border-white/5 p-4 space-y-3">
              <select 
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-[10px] font-bold uppercase text-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {POPULAR_AREAS.map(area => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>

              {AREA_DATA[selectedArea] ? (
                <div className="space-y-2">
                  <p className="text-[10px] text-slate-300 leading-relaxed italic">
                    {AREA_DATA[selectedArea].crowdPattern}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {AREA_DATA[selectedArea].popularSpots.map(spot => (
                      <span key={spot} className="px-1.5 py-0.5 bg-white/5 rounded text-[8px] text-slate-500 uppercase font-black">
                        {spot}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 italic">No micro-pattern data available for this sector.</p>
              )}
            </div>

            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Info size={14} className="text-blue-400" />
                <h4 className="text-[10px] font-bold text-white uppercase">Historical Insights</h4>
              </div>
              <p className="text-[10px] text-slate-300 leading-relaxed">
                AI Analysis: Chennai traffic patterns show a significant "Friday Surge" starting at 5 PM. 
                {selectedDay === 'Sunday' ? ' Sundays exhibit recreational peaks near beach corridors but overall lower commute volume.' : ''}
                {selectedDay === 'Monday' ? ' Monday mornings have the highest intensity in T. Nagar and Guindy zones.' : ''}
              </p>
              <div className="pt-2 border-t border-white/10">
                <div className="flex justify-between items-center text-[9px] text-slate-500">
                   <span>Data Confidence</span>
                   <span className="text-emerald-400 font-bold">98.4%</span>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full mt-1 overflow-hidden">
                   <div className="w-[98.4%] h-full bg-emerald-400" />
                </div>
             </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
