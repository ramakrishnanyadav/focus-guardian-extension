import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Trophy, ArrowRight, Check, ToggleLeft, ToggleRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FocusSession } from '@/hooks/useSessionHistory';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface PsychologicalInsightsProps {
  sessions?: FocusSession[];
}

// Mock emotional triggers data
const mockEmotionalData = [
  { trigger: 'Bored', score: 8, correlation: 0.72 },
  { trigger: 'Stressed', score: 6, correlation: 0.58 },
  { trigger: 'Tired', score: 7, correlation: 0.65 },
  { trigger: 'Anxious', score: 4, correlation: 0.41 },
  { trigger: 'Procrastinating', score: 9, correlation: 0.81 },
  { trigger: 'Celebrating', score: 3, correlation: 0.22 },
];

// Mock peer comparison data
const mockPeerData = {
  userDistractions: 12,
  communityAverage: 18,
  percentile25: 24,
  percentile50: 18,
  percentile75: 10,
};

// Generate real emotional data from sessions
const generateRealEmotionalData = (sessions: FocusSession[]) => {
  if (sessions.length === 0) return null;

  // Analyze patterns from sessions
  const avgDistractions = sessions.reduce((sum, s) => sum + s.distractionCount, 0) / sessions.length;
  const avgScore = sessions.reduce((sum, s) => sum + s.focusScore, 0) / sessions.length;
  
  // Infer emotional triggers from session patterns
  const morningsSessions = sessions.filter(s => {
    const hour = new Date(s.startTime).getHours();
    return hour >= 6 && hour < 12;
  });
  const afternoonSessions = sessions.filter(s => {
    const hour = new Date(s.startTime).getHours();
    return hour >= 12 && hour < 18;
  });
  const eveningSessions = sessions.filter(s => {
    const hour = new Date(s.startTime).getHours();
    return hour >= 18 || hour < 6;
  });

  const avgMorningDistractions = morningsSessions.length > 0 
    ? morningsSessions.reduce((sum, s) => sum + s.distractionCount, 0) / morningsSessions.length 
    : 0;
  const avgAfternoonDistractions = afternoonSessions.length > 0
    ? afternoonSessions.reduce((sum, s) => sum + s.distractionCount, 0) / afternoonSessions.length
    : 0;
  const avgEveningDistractions = eveningSessions.length > 0
    ? eveningSessions.reduce((sum, s) => sum + s.distractionCount, 0) / eveningSessions.length
    : 0;

  // Create emotional data based on real patterns
  return [
    { trigger: 'Morning Fatigue', score: Math.min(10, Math.round(avgMorningDistractions * 2)), correlation: avgMorningDistractions > avgDistractions ? 0.7 : 0.3 },
    { trigger: 'Afternoon Slump', score: Math.min(10, Math.round(avgAfternoonDistractions * 2)), correlation: avgAfternoonDistractions > avgDistractions ? 0.75 : 0.35 },
    { trigger: 'Evening Burnout', score: Math.min(10, Math.round(avgEveningDistractions * 2)), correlation: avgEveningDistractions > avgDistractions ? 0.68 : 0.28 },
    { trigger: 'Long Sessions', score: Math.min(10, Math.round(sessions.filter(s => s.duration > 1800).length / sessions.length * 10)), correlation: 0.55 },
    { trigger: 'Low Focus', score: Math.round((100 - avgScore) / 10), correlation: (100 - avgScore) / 100 },
    { trigger: 'High Focus', score: Math.round(avgScore / 10), correlation: avgScore / 100 },
  ];
};

// Generate real peer data from sessions
const generateRealPeerData = (sessions: FocusSession[]) => {
  if (sessions.length === 0) return null;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todaySessions = sessions.filter(s => s.startTime >= todayStart.getTime());
  const userDistractions = todaySessions.reduce((sum, s) => sum + s.distractionCount, 0);

  return {
    userDistractions,
    communityAverage: 18, // Simulated community average
    percentile25: 24,
    percentile50: 18,
    percentile75: 10,
  };
};

export const PsychologicalInsights = ({ sessions = [] }: PsychologicalInsightsProps) => {
  const [appliedIntervention, setAppliedIntervention] = useState(false);
  const [showMockData, setShowMockData] = useState(false);

  const realEmotionalData = useMemo(() => generateRealEmotionalData(sessions), [sessions]);
  const realPeerData = useMemo(() => generateRealPeerData(sessions), [sessions]);
  
  const hasRealData = realEmotionalData !== null && sessions.length > 0;
  const emotionalData = showMockData || !hasRealData ? mockEmotionalData : realEmotionalData;
  const peerData = showMockData || !hasRealData ? mockPeerData : realPeerData || mockPeerData;

  // Determine habit loop based on real data
  const habitCue = hasRealData && !showMockData 
    ? sessions.length > 5 ? 'After extended focus' : 'Starting work session'
    : 'Finish coding task';
  const habitRoutine = hasRealData && !showMockData
    ? sessions.some(s => s.distractionCount > 3) ? 'Tab switching' : 'Brief pause'
    : 'Check Twitter';

  return (
    <div className="space-y-4">
      {/* Toggle header */}
      <div className="flex items-center justify-end">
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

      {/* Card 1: Emotional Triggers */}
      <motion.div
        className="bg-slate-900/50 rounded-2xl border border-slate-800 p-5"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h3 className="text-sm font-semibold text-slate-200 mb-1">Emotional Triggers</h3>
        <p className="text-xs text-slate-500 mb-4">
          {showMockData ? 'Demo patterns' : `Based on ${sessions.length} sessions`}
        </p>
        
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={emotionalData} cx="50%" cy="50%" outerRadius="70%">
              <PolarGrid stroke="#334155" />
              <PolarAngleAxis 
                dataKey="trigger" 
                tick={{ fill: '#94a3b8', fontSize: 10 }}
              />
              <Radar
                name="Score"
                dataKey="score"
                stroke="#f59e0b"
                fill="#f59e0b"
                fillOpacity={0.3}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(value: number, name: string, props: any) => [
                  `Score: ${value}/10 | r=${props.payload.correlation.toFixed(2)}`,
                  'Correlation with distractions'
                ]}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <p className="text-xs text-slate-400 mt-2">
          Hover each axis to see correlation with distraction frequency
        </p>
      </motion.div>

      {/* Card 2: Habit Loop */}
      <motion.div
        className="bg-slate-900/50 rounded-2xl border border-slate-800 p-5"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h3 className="text-sm font-semibold text-slate-200 mb-4">Habit Loop Identified</h3>
        
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex-1 p-3 bg-amber-500/10 rounded-lg border border-amber-500/30">
            <p className="text-xs text-amber-400 font-medium mb-1">CUE</p>
            <p className="text-xs text-slate-300">{habitCue}</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 flex-shrink-0" />
          <div className="flex-1 p-3 bg-rose-500/10 rounded-lg border border-rose-500/30">
            <p className="text-xs text-rose-400 font-medium mb-1">ROUTINE</p>
            <p className="text-xs text-slate-300">{habitRoutine}</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 flex-shrink-0" />
          <div className="flex-1 p-3 bg-sky-500/10 rounded-lg border border-sky-500/30">
            <p className="text-xs text-sky-400 font-medium mb-1">REWARD</p>
            <p className="text-xs text-slate-300">Dopamine hit</p>
          </div>
        </div>

        <div className="p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/30 mb-3">
          <p className="text-xs text-emerald-400 font-medium mb-1">💡 Suggested Intervention</p>
          <p className="text-xs text-slate-300">
            Try a 5-minute walk instead — same reward pathway, better recovery for your brain.
          </p>
        </div>

        <Button
          size="sm"
          className={`w-full ${
            appliedIntervention 
              ? 'bg-emerald-600 hover:bg-emerald-700' 
              : 'bg-slate-700 hover:bg-slate-600'
          }`}
          onClick={() => setAppliedIntervention(true)}
          disabled={appliedIntervention}
        >
          {appliedIntervention ? (
            <>
              <Check className="w-4 h-4 mr-2" />
              Applied
            </>
          ) : (
            'Apply this change'
          )}
        </Button>
      </motion.div>

      {/* Card 3: Peer Comparison */}
      <motion.div
        className="bg-slate-900/50 rounded-2xl border border-slate-800 p-5"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5 }}
      >
        <h3 className="text-sm font-semibold text-slate-200 mb-4">Peer Comparison</h3>
        
        <div className="flex items-center gap-3 p-3 bg-amber-500/10 rounded-lg border border-amber-500/30 mb-4">
          <Trophy className="w-8 h-8 text-amber-400" />
          <div>
            <p className="text-lg font-bold text-slate-100">
              {peerData.userDistractions} <span className="text-sm font-normal text-slate-400">distractions/day</span>
            </p>
            <p className="text-xs text-amber-400">
              {peerData.userDistractions < peerData.communityAverage 
                ? `Better than ${Math.round((1 - peerData.userDistractions / peerData.communityAverage) * 100)}% of similar users`
                : 'Keep working to beat the average!'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 w-10">25th</span>
            <div className="flex-1 h-4 bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-rose-500/50"
                initial={{ width: 0 }}
                animate={{ width: `${(peerData.percentile25 / 30) * 100}%` }}
                transition={{ duration: 1, delay: 0.6 }}
              />
            </div>
            <span className="text-xs text-slate-400 w-8">{peerData.percentile25}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 w-10">50th</span>
            <div className="flex-1 h-4 bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-amber-500/50"
                initial={{ width: 0 }}
                animate={{ width: `${(peerData.percentile50 / 30) * 100}%` }}
                transition={{ duration: 1, delay: 0.7 }}
              />
            </div>
            <span className="text-xs text-slate-400 w-8">{peerData.percentile50}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 w-10">75th</span>
            <div className="flex-1 h-4 bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-emerald-500/50"
                initial={{ width: 0 }}
                animate={{ width: `${(peerData.percentile75 / 30) * 100}%` }}
                transition={{ duration: 1, delay: 0.8 }}
              />
            </div>
            <span className="text-xs text-slate-400 w-8">{peerData.percentile75}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-emerald-400 w-10 font-medium">You</span>
            <div className="flex-1 h-4 bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-emerald-500"
                initial={{ width: 0 }}
                animate={{ width: `${(peerData.userDistractions / 30) * 100}%` }}
                transition={{ duration: 1, delay: 0.9 }}
              />
            </div>
            <span className="text-xs text-emerald-400 w-8 font-medium">{peerData.userDistractions}</span>
          </div>
        </div>

        <p className="text-xs text-slate-500 mt-3 text-center">
          Anonymous comparison with users who have similar goals
        </p>
      </motion.div>
    </div>
  );
};
