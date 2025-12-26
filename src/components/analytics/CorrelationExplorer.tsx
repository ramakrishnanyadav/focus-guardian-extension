import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, X, ToggleLeft, ToggleRight } from 'lucide-react';
import { FocusSession } from '@/hooks/useSessionHistory';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

interface CorrelationExplorerProps {
  sessions?: FocusSession[];
}

interface CorrelationData {
  name: string;
  xLabel: string;
  yLabel: string;
  data: { x: number; y: number }[];
  correlation: number;
  interpretation: string;
}

// Generate mock correlation data
const generateMockCorrelationData = (): CorrelationData[] => {
  const generatePoints = (correlation: number, n: number = 30) => {
    const points = [];
    for (let i = 0; i < n; i++) {
      const x = Math.random() * 10;
      const noise = (1 - Math.abs(correlation)) * (Math.random() - 0.5) * 10;
      const y = correlation > 0 
        ? x * Math.abs(correlation) + noise + 5
        : (10 - x) * Math.abs(correlation) + noise + 5;
      points.push({ 
        x: Math.round(x * 10) / 10, 
        y: Math.max(0, Math.min(15, Math.round(y * 10) / 10))
      });
    }
    return points;
  };

  return [
    {
      name: 'sleep',
      xLabel: 'Sleep (hours)',
      yLabel: 'Distractions',
      data: generatePoints(-0.72),
      correlation: -0.72,
      interpretation: "Strong negative correlation: You're 3x more distracted on <5 hours sleep",
    },
    {
      name: 'stress',
      xLabel: 'Stress Level (1-10)',
      yLabel: 'Distractions',
      data: generatePoints(0.65),
      correlation: 0.65,
      interpretation: "High stress days correlate with 2x more distraction attempts",
    },
    {
      name: 'previous',
      xLabel: 'Yesterday Focus (hrs)',
      yLabel: 'Distractions',
      data: generatePoints(-0.48),
      correlation: -0.48,
      interpretation: "Good focus days create momentum for the next day",
    },
    {
      name: 'breaks',
      xLabel: 'Time Since Break (min)',
      yLabel: 'Distractions',
      data: generatePoints(0.58),
      correlation: 0.58,
      interpretation: "Distraction urges increase significantly after 90+ min without breaks",
    },
  ];
};

// Generate real correlation data from sessions
const generateRealCorrelationData = (sessions: FocusSession[]): CorrelationData[] | null => {
  if (sessions.length < 5) return null;

  // Session duration vs distractions
  const durationData = sessions.map(s => ({
    x: Math.round(s.duration / 60), // minutes
    y: s.distractionCount
  }));
  const durationCorr = calculateCorrelation(durationData);

  // Focus score vs distractions (inverse)
  const scoreData = sessions.map(s => ({
    x: s.focusScore / 10,
    y: s.distractionCount
  }));
  const scoreCorr = calculateCorrelation(scoreData);

  // Time of day vs distractions
  const timeData = sessions.map(s => ({
    x: new Date(s.startTime).getHours(),
    y: s.distractionCount
  }));
  const timeCorr = calculateCorrelation(timeData);

  // Time lost vs score
  const lostTimeData = sessions.map(s => ({
    x: Math.round(s.totalDistractionTime / 1000 / 60), // minutes
    y: s.focusScore
  }));
  const lostTimeCorr = calculateCorrelation(lostTimeData);

  return [
    {
      name: 'duration',
      xLabel: 'Session Length (min)',
      yLabel: 'Distractions',
      data: durationData.slice(0, 30),
      correlation: durationCorr,
      interpretation: durationCorr > 0 
        ? "Longer sessions tend to have more distractions — consider shorter focus bursts"
        : "You maintain focus well in longer sessions — great stamina!",
    },
    {
      name: 'score',
      xLabel: 'Focus Score (0-10)',
      yLabel: 'Distractions',
      data: scoreData.slice(0, 30),
      correlation: scoreCorr,
      interpretation: "Focus score naturally decreases with more distractions",
    },
    {
      name: 'time',
      xLabel: 'Hour of Day',
      yLabel: 'Distractions',
      data: timeData.slice(0, 30),
      correlation: timeCorr,
      interpretation: timeCorr > 0 
        ? "You tend to get more distracted later in the day"
        : "Morning sessions show more distractions — try afternoon focus blocks",
    },
    {
      name: 'lostTime',
      xLabel: 'Time Lost (min)',
      yLabel: 'Focus Score',
      data: lostTimeData.slice(0, 30),
      correlation: lostTimeCorr,
      interpretation: "Time lost to distractions directly impacts your focus score",
    },
  ];
};

// Calculate Pearson correlation coefficient
const calculateCorrelation = (data: { x: number; y: number }[]): number => {
  if (data.length < 2) return 0;
  
  const n = data.length;
  const sumX = data.reduce((sum, p) => sum + p.x, 0);
  const sumY = data.reduce((sum, p) => sum + p.y, 0);
  const sumXY = data.reduce((sum, p) => sum + p.x * p.y, 0);
  const sumX2 = data.reduce((sum, p) => sum + p.x * p.x, 0);
  const sumY2 = data.reduce((sum, p) => sum + p.y * p.y, 0);
  
  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  
  if (denominator === 0) return 0;
  return Math.round((numerator / denominator) * 100) / 100;
};

export const CorrelationExplorer = ({ sessions = [] }: CorrelationExplorerProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedPlot, setSelectedPlot] = useState<CorrelationData | null>(null);
  const [showMockData, setShowMockData] = useState(false);
  
  const realCorrelationData = useMemo(() => generateRealCorrelationData(sessions), [sessions]);
  const mockCorrelationData = useMemo(() => generateMockCorrelationData(), []);
  
  const hasRealData = realCorrelationData !== null && sessions.length >= 5;
  const correlationData = showMockData || !hasRealData ? mockCorrelationData : realCorrelationData;

  const getCorrelationColor = (r: number) => {
    const absR = Math.abs(r);
    if (absR >= 0.7) return r > 0 ? '#ef4444' : '#22c55e';
    if (absR >= 0.4) return '#f59e0b';
    return '#64748b';
  };

  return (
    <motion.div
      className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-6 flex items-center justify-between hover:bg-slate-800/30 transition-colors"
      >
        <div className="text-left">
          <div className="flex items-center gap-3">
            <h2 id="correlation-heading" className="text-lg font-semibold text-slate-100">
              Correlation Explorer
            </h2>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setShowMockData(!showMockData);
              }}
              className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              {showMockData ? (
                <ToggleRight className="w-5 h-5 text-amber-400" />
              ) : (
                <ToggleLeft className="w-5 h-5" />
              )}
              {showMockData ? 'Mock' : 'Real'}
            </span>
          </div>
          <p className="text-sm text-slate-400">
            {showMockData 
              ? 'Demo patterns' 
              : hasRealData 
                ? `Based on ${sessions.length} sessions` 
                : 'Need 5+ sessions for correlations'}
          </p>
        </div>
        <motion.div
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-5 h-5 text-slate-400" />
        </motion.div>
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="p-6 pt-0">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                {correlationData.map((item) => (
                  <motion.button
                    key={item.name}
                    onClick={() => setSelectedPlot(item)}
                    className={`p-4 rounded-xl border transition-all ${
                      selectedPlot?.name === item.name
                        ? 'bg-slate-700 border-slate-500'
                        : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="h-24 mb-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                          <Scatter
                            data={item.data}
                            fill={getCorrelationColor(item.correlation)}
                            fillOpacity={0.6}
                          />
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                    
                    <p className="text-xs text-slate-300 font-medium truncate">{item.xLabel}</p>
                    <p 
                      className="text-lg font-bold"
                      style={{ color: getCorrelationColor(item.correlation) }}
                    >
                      r = {item.correlation.toFixed(2)}
                    </p>
                  </motion.button>
                ))}
              </div>

              <AnimatePresence>
                {selectedPlot && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="bg-slate-800 rounded-xl p-6 relative"
                  >
                    <button
                      onClick={() => setSelectedPlot(null)}
                      className="absolute top-4 right-4 text-slate-400 hover:text-slate-200"
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <div className="flex flex-col lg:flex-row gap-6">
                      <div className="flex-1 h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis 
                              type="number" 
                              dataKey="x" 
                              name={selectedPlot.xLabel}
                              stroke="#64748b"
                              fontSize={11}
                              label={{ 
                                value: selectedPlot.xLabel, 
                                position: 'bottom', 
                                fill: '#64748b',
                                fontSize: 11 
                              }}
                            />
                            <YAxis 
                              type="number" 
                              dataKey="y" 
                              name={selectedPlot.yLabel}
                              stroke="#64748b"
                              fontSize={11}
                              label={{ 
                                value: selectedPlot.yLabel, 
                                angle: -90, 
                                position: 'insideLeft',
                                fill: '#64748b',
                                fontSize: 11 
                              }}
                            />
                            <Tooltip
                              cursor={{ strokeDasharray: '3 3' }}
                              contentStyle={{
                                backgroundColor: '#1e293b',
                                border: '1px solid #334155',
                                borderRadius: '8px',
                              }}
                            />
                            <Scatter
                              data={selectedPlot.data}
                              fill={getCorrelationColor(selectedPlot.correlation)}
                              fillOpacity={0.7}
                            />
                            <ReferenceLine
                              segment={[
                                { x: 0, y: selectedPlot.correlation > 0 ? 5 : 12 },
                                { x: 10, y: selectedPlot.correlation > 0 ? 12 : 5 }
                              ]}
                              stroke={getCorrelationColor(selectedPlot.correlation)}
                              strokeWidth={2}
                              strokeDasharray="5 5"
                            />
                          </ScatterChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="lg:w-64">
                        <h3 className="text-sm font-semibold text-slate-200 mb-2">
                          {selectedPlot.xLabel} vs {selectedPlot.yLabel}
                        </h3>
                        
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-xs text-slate-400">Correlation:</span>
                          <span 
                            className="text-2xl font-bold"
                            style={{ color: getCorrelationColor(selectedPlot.correlation) }}
                          >
                            {selectedPlot.correlation.toFixed(2)}
                          </span>
                        </div>

                        <p className="text-sm text-slate-300 p-3 bg-slate-700/50 rounded-lg">
                          {selectedPlot.interpretation}
                        </p>

                        <div className="mt-4 text-xs text-slate-500">
                          <p><strong>r = 1.0:</strong> Perfect positive correlation</p>
                          <p><strong>r = -1.0:</strong> Perfect negative correlation</p>
                          <p><strong>r = 0:</strong> No correlation</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!selectedPlot && (
                <p className="text-center text-sm text-slate-500">
                  Click any chart above to explore the correlation in detail
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
