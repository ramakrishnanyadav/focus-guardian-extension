import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Slider } from '@/components/ui/slider';
import { ToggleLeft, ToggleRight } from 'lucide-react';
import { FocusSession } from '@/hooks/useSessionHistory';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  Legend,
  ReferenceLine,
} from 'recharts';

interface PredictiveModelingProps {
  sessions?: FocusSession[];
}

// Generate mock prediction data
const generateMockData = (focusHours: number) => {
  const data = [];
  const now = new Date();
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const baseDistractions = 20 - (30 - i) * 0.2 + (Math.random() - 0.5) * 4;
    
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      historical: Math.max(5, Math.round(baseDistractions)),
      type: 'historical',
    });
  }
  
  const lastHistorical = data[data.length - 1].historical || 14;
  
  for (let i = 1; i <= 14; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() + i);
    
    const currentTrajectory = Math.max(8, lastHistorical - i * 0.3 + (Math.random() - 0.5) * 2);
    const focusMultiplier = 1 + (focusHours - 4) * 0.15;
    const optimizedTrajectory = Math.max(5, lastHistorical - i * 0.5 * focusMultiplier + (Math.random() - 0.5) * 1.5);
    
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      currentPrediction: Math.round(currentTrajectory),
      optimizedPrediction: Math.round(optimizedTrajectory),
      upperBound: Math.round(currentTrajectory + 3),
      lowerBound: Math.round(Math.max(5, currentTrajectory - 3)),
      type: 'prediction',
    });
  }
  
  return data;
};

// Generate real prediction data from sessions
const generateRealData = (sessions: FocusSession[], focusHours: number) => {
  if (sessions.length === 0) return null;

  const data = [];
  const now = new Date();
  
  // Group sessions by day for historical data
  const sessionsByDay: Record<string, FocusSession[]> = {};
  sessions.forEach(session => {
    const date = new Date(session.startTime);
    const dateKey = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (!sessionsByDay[dateKey]) {
      sessionsByDay[dateKey] = [];
    }
    sessionsByDay[dateKey].push(session);
  });

  // Build historical data from actual sessions (last 30 days)
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateKey = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    
    const daySessions = sessionsByDay[dateKey] || [];
    const dayDistractions = daySessions.reduce((sum, s) => sum + s.distractionCount, 0);
    
    data.push({
      date: dateKey,
      historical: daySessions.length > 0 ? dayDistractions : null,
      type: 'historical',
    });
  }

  // Calculate average distractions from real data
  const recentSessions = sessions.slice(0, 14);
  const avgDistractions = recentSessions.length > 0 
    ? recentSessions.reduce((sum, s) => sum + s.distractionCount, 0) / recentSessions.length 
    : 10;

  // Predictions based on real trends
  for (let i = 1; i <= 14; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() + i);
    
    const currentTrajectory = Math.max(2, avgDistractions - i * 0.2);
    const focusMultiplier = 1 + (focusHours - 4) * 0.15;
    const optimizedTrajectory = Math.max(1, avgDistractions - i * 0.4 * focusMultiplier);
    
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      currentPrediction: Math.round(currentTrajectory),
      optimizedPrediction: Math.round(optimizedTrajectory),
      upperBound: Math.round(currentTrajectory + 2),
      lowerBound: Math.round(Math.max(1, currentTrajectory - 2)),
      type: 'prediction',
    });
  }
  
  return data;
};

export const PredictiveModeling = ({ sessions = [] }: PredictiveModelingProps) => {
  const [focusHours, setFocusHours] = useState(6);
  const [showMockData, setShowMockData] = useState(false);
  
  const realData = useMemo(() => generateRealData(sessions, focusHours), [sessions, focusHours]);
  const mockData = useMemo(() => generateMockData(focusHours), [focusHours]);
  
  const hasRealData = realData !== null && sessions.length > 0;
  const data = showMockData || !hasRealData ? mockData : realData;

  // Calculate improvement projections
  const avgDistractions = sessions.length > 0 
    ? sessions.reduce((sum, s) => sum + s.distractionCount, 0) / sessions.length 
    : 14;
  const currentImprovement = 15;
  const optimizedImprovement = Math.round(25 + (focusHours - 4) * 5);

  return (
    <motion.div
      className="bg-slate-900/50 rounded-2xl border border-slate-800 p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
    >
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h2 id="prediction-heading" className="text-lg font-semibold text-slate-100">
              Predictive Trajectory
            </h2>
            <button
              onClick={() => setShowMockData(!showMockData)}
              className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 transition-colors"
            >
              {showMockData ? (
                <ToggleRight className="w-5 h-5 text-amber-400" />
              ) : (
                <ToggleLeft className="w-5 h-5" />
              )}
              {showMockData ? 'Mock' : 'Real'}
            </button>
          </div>
          <p className="text-sm text-slate-400">
            {showMockData 
              ? 'Demo prediction based on sample data' 
              : `Based on your ${sessions.length} sessions (avg ${avgDistractions.toFixed(1)} distractions)`}
          </p>
        </div>

        <div className="lg:w-80 p-4 bg-slate-800/50 rounded-xl">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-slate-300">Daily focus hours target</span>
            <span className="text-lg font-bold text-emerald-400">{focusHours}h</span>
          </div>
          <Slider
            value={[focusHours]}
            onValueChange={(value) => setFocusHours(value[0])}
            min={2}
            max={10}
            step={0.5}
            className="w-full"
          />
          <p className="text-xs text-slate-500 mt-2">
            Adjust to see impact on predicted trajectory
          </p>
        </div>
      </div>

      <div className="h-[350px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 20, right: 30, bottom: 20, left: 0 }}>
            <defs>
              <linearGradient id="confidenceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
            </defs>
            
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
            
            <XAxis 
              dataKey="date" 
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              interval="preserveStartEnd"
            />
            
            <YAxis 
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              label={{ 
                value: 'Distractions/day', 
                angle: -90, 
                position: 'insideLeft',
                style: { fill: '#64748b', fontSize: 11 }
              }}
            />

            <ReferenceLine 
              x={data[29]?.date} 
              stroke="#f59e0b" 
              strokeDasharray="5 5"
              label={{ value: 'Today', position: 'top', fill: '#f59e0b', fontSize: 10 }}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
              }}
              labelStyle={{ color: '#f1f5f9' }}
            />

            <Legend 
              verticalAlign="top" 
              height={36}
              formatter={(value) => <span className="text-slate-300 text-xs">{value}</span>}
            />

            <Area
              type="monotone"
              dataKey="upperBound"
              stroke="none"
              fill="url(#confidenceGradient)"
              name="Confidence Interval"
            />

            <Line
              type="monotone"
              dataKey="historical"
              stroke="#94a3b8"
              strokeWidth={2}
              dot={false}
              name="Historical"
              connectNulls
            />

            <Line
              type="monotone"
              dataKey="currentPrediction"
              stroke="#f59e0b"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              name="Current habits"
            />

            <Line
              type="monotone"
              dataKey="optimizedPrediction"
              stroke="#22c55e"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              name="With interventions"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div className="p-4 bg-amber-500/10 rounded-xl border border-amber-500/30">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-0.5 bg-amber-500" style={{ borderStyle: 'dashed' }} />
            <span className="text-sm font-medium text-amber-300">If you maintain current habits</span>
          </div>
          <p className="text-xs text-slate-400">
            Projected improvement: <strong className="text-slate-200">{currentImprovement}% reduction</strong> in 14 days
          </p>
        </div>
        
        <div className="p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/30">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-0.5 bg-emerald-500" style={{ borderStyle: 'dashed' }} />
            <span className="text-sm font-medium text-emerald-300">With recommended interventions</span>
          </div>
          <p className="text-xs text-slate-400">
            Projected improvement: <strong className="text-slate-200">{optimizedImprovement}% reduction</strong> in 14 days
          </p>
        </div>
      </div>
    </motion.div>
  );
};
