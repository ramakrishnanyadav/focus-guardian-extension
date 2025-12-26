import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { FlaskConical } from 'lucide-react';
import type { FocusSession } from '@/hooks/useSessionHistory';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hours = Array.from({ length: 24 }, (_, i) => i);

interface TemporalHeatmapProps {
  sessions?: FocusSession[];
}

// Generate real heatmap data from sessions
const generateRealHeatmapData = (sessions: FocusSession[]) => {
  const data: { day: number; hour: number; value: number; avgDuration: number }[] = [];
  
  // Initialize all cells with zero
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      data.push({ day, hour, value: 0, avgDuration: 0 });
    }
  }

  // Aggregate distractions by day/hour from real sessions
  const cellMap = new Map<string, { distractions: number; durations: number[]; count: number }>();
  
  sessions.forEach(session => {
    const startDate = new Date(session.startTime);
    const day = (startDate.getDay() + 6) % 7; // Convert to Mon=0
    const hour = startDate.getHours();
    const key = `${day}-${hour}`;
    
    const existing = cellMap.get(key) || { distractions: 0, durations: [], count: 0 };
    existing.distractions += session.distractionCount;
    existing.durations.push(session.duration);
    existing.count += 1;
    cellMap.set(key, existing);
  });

  // Update data with real values
  data.forEach(cell => {
    const key = `${cell.day}-${cell.hour}`;
    const stats = cellMap.get(key);
    if (stats) {
      cell.value = stats.distractions;
      cell.avgDuration = stats.durations.length > 0 
        ? Math.round(stats.durations.reduce((a, b) => a + b, 0) / stats.durations.length / 60)
        : 0;
    }
  });

  return data;
};

// Generate mock heatmap data for demo
const generateMockHeatmapData = () => {
  const data: { day: number; hour: number; value: number; avgDuration: number }[] = [];
  
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      let baseValue = Math.random() * 3;
      
      if (hour >= 9 && hour <= 17 && day < 5) {
        baseValue += 3 + Math.random() * 5;
      }
      
      if (hour >= 14 && hour <= 16 && day < 5) {
        baseValue += 4 + Math.random() * 4;
      }
      
      if (day === 4 && hour >= 14) {
        baseValue += 3;
      }
      
      if (day >= 5 && hour < 10) {
        baseValue = Math.random() * 2;
      }
      
      data.push({
        day,
        hour,
        value: Math.round(Math.max(0, baseValue)),
        avgDuration: Math.round(5 + Math.random() * 20),
      });
    }
  }
  
  return data;
};

// Identify danger zones and flow states
const identifyZones = (data: ReturnType<typeof generateMockHeatmapData>) => {
  const dangerZones: { day: number; hour: number }[] = [];
  const flowZones: { day: number; hour: number }[] = [];
  
  data.forEach(cell => {
    if (cell.value >= 8) {
      dangerZones.push({ day: cell.day, hour: cell.hour });
    } else if (cell.value <= 1 && cell.hour >= 6 && cell.hour <= 22) {
      flowZones.push({ day: cell.day, hour: cell.hour });
    }
  });
  
  return { dangerZones, flowZones };
};

// Color scale (cold to hot)
const getColor = (value: number, max: number) => {
  if (max === 0) return 'bg-slate-800';
  const ratio = value / max;
  
  if (ratio < 0.1) return 'bg-slate-800';
  if (ratio < 0.25) return 'bg-sky-900';
  if (ratio < 0.4) return 'bg-sky-700';
  if (ratio < 0.55) return 'bg-amber-700';
  if (ratio < 0.7) return 'bg-orange-600';
  if (ratio < 0.85) return 'bg-rose-600';
  return 'bg-rose-500';
};

export const TemporalHeatmap = ({ sessions = [] }: TemporalHeatmapProps) => {
  const [hoveredCell, setHoveredCell] = useState<{ day: number; hour: number } | null>(null);
  const [showMockData, setShowMockData] = useState(false);
  
  const realData = useMemo(() => generateRealHeatmapData(sessions), [sessions]);
  const mockData = useMemo(() => generateMockHeatmapData(), []);
  
  const data = showMockData ? mockData : realData;
  const maxValue = useMemo(() => Math.max(...data.map(d => d.value), 1), [data]);
  const { dangerZones, flowZones } = useMemo(() => identifyZones(data), [data]);
  
  const totalDistractions = useMemo(() => data.reduce((sum, d) => sum + d.value, 0), [data]);
  const hasRealData = sessions.length > 0;

  const getCellData = (day: number, hour: number) => {
    return data.find(d => d.day === day && d.hour === hour);
  };

  const isDangerZone = (day: number, hour: number) => {
    return dangerZones.some(z => z.day === day && z.hour === hour);
  };

  const isFlowZone = (day: number, hour: number) => {
    return flowZones.some(z => z.day === day && z.hour === hour);
  };

  return (
    <motion.div
      className="bg-slate-900/50 rounded-2xl border border-slate-800 p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex flex-col lg:flex-row lg:items-start gap-6">
        {/* Heatmap */}
        <div className="flex-1 overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 id="heatmap-heading" className="text-lg font-semibold text-slate-100">
              Vulnerability Map
            </h2>
            
            {/* Toggle for mock data */}
            <div className="flex items-center gap-2">
              <FlaskConical className={`w-4 h-4 ${showMockData ? 'text-amber-400' : 'text-slate-500'}`} />
              <Switch 
                id="mock-toggle" 
                checked={showMockData} 
                onCheckedChange={setShowMockData}
              />
              <Label htmlFor="mock-toggle" className="text-xs text-slate-400 cursor-pointer">
                Demo Data
              </Label>
            </div>
          </div>

          {/* No data message */}
          {!showMockData && !hasRealData && (
            <div className="text-center py-8 text-slate-400">
              <p className="mb-2">No session data yet.</p>
              <p className="text-sm">Complete focus sessions to see your vulnerability patterns, or toggle Demo Data to preview.</p>
            </div>
          )}

          {/* Show indicator when viewing real vs demo */}
          {(hasRealData || showMockData) && (
            <div className={`text-xs mb-3 px-2 py-1 rounded inline-flex items-center gap-1.5 ${
              showMockData 
                ? 'bg-amber-500/20 text-amber-300' 
                : 'bg-emerald-500/20 text-emerald-300'
            }`}>
              {showMockData ? (
                <>
                  <FlaskConical className="w-3 h-3" />
                  Showing demo data for preview
                </>
              ) : (
                <>
                  <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                  Real data from {sessions.length} session{sessions.length !== 1 ? 's' : ''} • {totalDistractions} total distractions
                </>
              )}
            </div>
          )}
          
          {(hasRealData || showMockData) && (
            <div className="min-w-[600px]">
              {/* Hour labels */}
              <div className="flex ml-12 mb-2">
                {hours.filter(h => h % 3 === 0).map(hour => (
                  <div 
                    key={hour} 
                    className="text-xs text-slate-500 font-mono"
                    style={{ width: `${100 / 8}%` }}
                  >
                    {hour.toString().padStart(2, '0')}:00
                  </div>
                ))}
              </div>

              {/* Grid */}
              <div className="space-y-1">
                {days.map((day, dayIndex) => (
                  <div key={day} className="flex items-center gap-2">
                    <span className="w-10 text-xs text-slate-500 font-medium">{day}</span>
                    <div className="flex-1 flex gap-0.5">
                      {hours.map((hour, hourIndex) => {
                        const cellData = getCellData(dayIndex, hour);
                        const isDanger = isDangerZone(dayIndex, hour);
                        const isFlow = isFlowZone(dayIndex, hour);
                        const delay = (dayIndex * 24 + hourIndex) * 0.005;

                        return (
                          <Tooltip key={hour}>
                            <TooltipTrigger asChild>
                              <motion.div
                                className={`
                                  flex-1 h-8 rounded-sm cursor-pointer transition-all
                                  ${getColor(cellData?.value || 0, maxValue)}
                                  ${isDanger ? 'ring-2 ring-rose-500 ring-offset-1 ring-offset-slate-900' : ''}
                                  ${isFlow ? 'ring-2 ring-emerald-500 ring-offset-1 ring-offset-slate-900' : ''}
                                  hover:ring-2 hover:ring-slate-400
                                `}
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay, duration: 0.2 }}
                                onMouseEnter={() => setHoveredCell({ day: dayIndex, hour })}
                                onMouseLeave={() => setHoveredCell(null)}
                                aria-label={`${day} ${hour}:00 - ${cellData?.value} distractions`}
                              />
                            </TooltipTrigger>
                            <TooltipContent 
                              side="top"
                              className="bg-slate-800 border-slate-700 text-slate-100"
                            >
                              <p className="font-medium">
                                {day} {hour.toString().padStart(2, '0')}:00
                              </p>
                              <p className="text-sm text-slate-400">
                                {cellData?.value} distraction{cellData?.value !== 1 ? 's' : ''} 
                                {cellData?.avgDuration ? ` • avg ${cellData.avgDuration} min` : ''}
                              </p>
                              {isDanger && (
                                <p className="text-xs text-rose-400 mt-1">⚠️ Danger zone</p>
                              )}
                              {isFlow && (
                                <p className="text-xs text-emerald-400 mt-1">✨ Flow state time</p>
                              )}
                            </TooltipContent>
                          </Tooltip>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="lg:w-64 p-4 bg-slate-800/50 rounded-xl">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">Reading This Map</h3>
          
          {/* Color scale */}
          <div className="mb-4">
            <p className="text-xs text-slate-400 mb-2">Distraction Density</p>
            <div className="flex h-3 rounded overflow-hidden">
              <div className="flex-1 bg-slate-800" />
              <div className="flex-1 bg-sky-900" />
              <div className="flex-1 bg-sky-700" />
              <div className="flex-1 bg-amber-700" />
              <div className="flex-1 bg-orange-600" />
              <div className="flex-1 bg-rose-600" />
              <div className="flex-1 bg-rose-500" />
            </div>
            <div className="flex justify-between text-xs text-slate-500 mt-1">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>

          {/* Zone indicators */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-slate-700 ring-2 ring-rose-500" />
              <div>
                <p className="text-xs font-medium text-slate-200">Danger Zone</p>
                <p className="text-xs text-slate-400">8+ distractions/hour</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-slate-700 ring-2 ring-emerald-500" />
              <div>
                <p className="text-xs font-medium text-slate-200">Flow State</p>
                <p className="text-xs text-slate-400">0-1 distractions/hour</p>
              </div>
            </div>
          </div>

          {/* Key insight - only show with data */}
          {(hasRealData || showMockData) && dangerZones.length > 0 && (
            <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
              <p className="text-xs text-amber-200">
                <strong>Pattern detected:</strong> {showMockData 
                  ? 'Your 2-4 PM window shows 3x higher vulnerability. Consider scheduling important focus work in morning hours.'
                  : `You have ${dangerZones.length} danger zone${dangerZones.length !== 1 ? 's' : ''}. Review your patterns to identify triggers.`
                }
              </p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
