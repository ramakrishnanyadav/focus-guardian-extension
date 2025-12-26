import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ToggleLeft, ToggleRight } from 'lucide-react';
import { FocusSession } from '@/hooks/useSessionHistory';

interface TriggerAnalysisProps {
  sessions?: FocusSession[];
}

// Mock flow data for demo
const mockFlowData = {
  triggers: [
    { id: 'task', label: 'Completed task', value: 45 },
    { id: 'notification', label: 'Notification', value: 38 },
    { id: 'bored', label: 'Felt bored', value: 32 },
    { id: 'stress', label: 'Stress relief', value: 25 },
  ],
  distractions: [
    { id: 'social', label: 'Social Media', color: '#f97316' },
    { id: 'news', label: 'News', color: '#3b82f6' },
    { id: 'gaming', label: 'Gaming', color: '#a855f7' },
    { id: 'video', label: 'Video', color: '#ec4899' },
  ],
  outcomes: [
    { id: 'gave-in', label: 'Gave in', color: '#ef4444' },
    { id: 'resisted', label: 'Resisted', color: '#22c55e' },
    { id: 'break', label: 'Took break', color: '#eab308' },
  ],
  flows: [
    { from: 'task', to: 'social', outcome: 'gave-in', value: 12, examples: ['Mon 3:24 PM - After finishing API integration', 'Wed 11:15 AM - Post code review'] },
    { from: 'task', to: 'social', outcome: 'resisted', value: 18, examples: ['Tue 2:30 PM - Used breathing intervention', 'Thu 4:45 PM - Walked instead'] },
    { from: 'task', to: 'news', outcome: 'gave-in', value: 8, examples: ['Fri 10:00 AM - Checked headlines'] },
    { from: 'notification', to: 'social', outcome: 'gave-in', value: 22, examples: ['Multiple times - Instagram DM notifications'] },
    { from: 'notification', to: 'social', outcome: 'resisted', value: 10, examples: ['Ignored notification, continued work'] },
    { from: 'bored', to: 'video', outcome: 'gave-in', value: 15, examples: ['During slow compilation times'] },
    { from: 'bored', to: 'gaming', outcome: 'break', value: 8, examples: ['Quick game during lunch'] },
    { from: 'stress', to: 'social', outcome: 'gave-in', value: 12, examples: ['After difficult meetings'] },
    { from: 'stress', to: 'news', outcome: 'resisted', value: 8, examples: ['Chose meditation instead'] },
  ],
};

interface SelectedFlow {
  from: string;
  to: string;
  outcome: string;
  examples: string[];
}

// Generate real flow data from sessions
const generateRealFlowData = (sessions: FocusSession[]) => {
  if (sessions.length === 0) {
    return null;
  }

  // Analyze sessions to create trigger patterns
  const hourlyPatterns: Record<string, number> = {};
  let totalDistractions = 0;
  let resistedCount = 0;
  let gaveInCount = 0;

  sessions.forEach(session => {
    const hour = new Date(session.startTime).getHours();
    const timeOfDay = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
    hourlyPatterns[timeOfDay] = (hourlyPatterns[timeOfDay] || 0) + session.distractionCount;
    totalDistractions += session.distractionCount;
    
    if (session.focusScore >= 70) {
      resistedCount += Math.max(0, session.distractionCount);
    } else {
      gaveInCount += session.distractionCount;
    }
  });

  const triggers = [
    { id: 'morning', label: 'Morning sessions', value: hourlyPatterns['morning'] || 0 },
    { id: 'afternoon', label: 'Afternoon sessions', value: hourlyPatterns['afternoon'] || 0 },
    { id: 'evening', label: 'Evening sessions', value: hourlyPatterns['evening'] || 0 },
    { id: 'long-session', label: 'Long sessions (>30m)', value: sessions.filter(s => s.duration > 1800).length },
  ];

  const flows = [
    { 
      from: 'morning', 
      to: 'social', 
      outcome: resistedCount > gaveInCount ? 'resisted' : 'gave-in', 
      value: hourlyPatterns['morning'] || 1, 
      examples: sessions.slice(0, 2).map(s => new Date(s.startTime).toLocaleString()) 
    },
    { 
      from: 'afternoon', 
      to: 'news', 
      outcome: 'gave-in', 
      value: hourlyPatterns['afternoon'] || 1, 
      examples: ['Based on your afternoon sessions'] 
    },
    { 
      from: 'evening', 
      to: 'video', 
      outcome: 'break', 
      value: hourlyPatterns['evening'] || 1, 
      examples: ['Evening focus patterns'] 
    },
  ];

  return {
    triggers,
    distractions: mockFlowData.distractions,
    outcomes: mockFlowData.outcomes,
    flows,
  };
};

export const TriggerAnalysis = ({ sessions = [] }: TriggerAnalysisProps) => {
  const [selectedFlow, setSelectedFlow] = useState<SelectedFlow | null>(null);
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const [showMockData, setShowMockData] = useState(false);

  const realFlowData = useMemo(() => generateRealFlowData(sessions), [sessions]);
  const hasRealData = realFlowData !== null && sessions.length > 0;
  const flowData = showMockData || !hasRealData ? mockFlowData : realFlowData;

  const totalValue = flowData.flows.reduce((sum, f) => sum + f.value, 0);

  const getTriggerY = (id: string) => {
    const index = flowData.triggers.findIndex(t => t.id === id);
    return 40 + index * 80;
  };

  const getDistractionY = (id: string) => {
    const index = flowData.distractions.findIndex(d => d.id === id);
    return 60 + index * 70;
  };

  const getOutcomeY = (id: string) => {
    const index = flowData.outcomes.findIndex(o => o.id === id);
    return 80 + index * 90;
  };

  const getOutcomeColor = (outcome: string) => {
    return flowData.outcomes.find(o => o.id === outcome)?.color || '#666';
  };

  return (
    <motion.div
      className="bg-slate-900/50 rounded-2xl border border-slate-800 p-6 h-full"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-semibold text-slate-100">Trigger Analysis</h2>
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
      
      {!hasRealData && !showMockData && (
        <p className="text-xs text-amber-400 mb-4">No session data yet. Complete focus sessions to see real patterns.</p>
      )}
      
      <p className="text-sm text-slate-400 mb-6">
        {showMockData ? 'Demo data showing example patterns' : `Based on ${sessions.length} sessions`}
      </p>

      <div className="relative">
        <svg viewBox="0 0 500 340" className="w-full h-auto">
          <text x="40" y="20" className="fill-slate-400 text-xs font-medium">Triggers</text>
          <text x="220" y="20" className="fill-slate-400 text-xs font-medium">Distraction</text>
          <text x="410" y="20" className="fill-slate-400 text-xs font-medium">Outcome</text>

          {flowData.flows.map((flow, i) => {
            const pathId = `${flow.from}-${flow.to}-${flow.outcome}`;
            const isHovered = hoveredPath === pathId;
            const isSelected = selectedFlow?.from === flow.from && 
                              selectedFlow?.to === flow.to && 
                              selectedFlow?.outcome === flow.outcome;
            const thickness = Math.max(2, (flow.value / Math.max(totalValue, 1)) * 40);
            
            const startY = getTriggerY(flow.from);
            const midY = getDistractionY(flow.to);
            const endY = getOutcomeY(flow.outcome);

            return (
              <g key={pathId}>
                <motion.path
                  d={`M 100 ${startY} C 160 ${startY}, 160 ${midY}, 220 ${midY}`}
                  fill="none"
                  stroke={getOutcomeColor(flow.outcome)}
                  strokeWidth={thickness}
                  strokeOpacity={isHovered || isSelected ? 0.8 : 0.3}
                  className="cursor-pointer transition-opacity"
                  onMouseEnter={() => setHoveredPath(pathId)}
                  onMouseLeave={() => setHoveredPath(null)}
                  onClick={() => setSelectedFlow({
                    from: flow.from,
                    to: flow.to,
                    outcome: flow.outcome,
                    examples: flow.examples,
                  })}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1, delay: i * 0.1 }}
                />
                <motion.path
                  d={`M 300 ${midY} C 360 ${midY}, 360 ${endY}, 420 ${endY}`}
                  fill="none"
                  stroke={getOutcomeColor(flow.outcome)}
                  strokeWidth={thickness}
                  strokeOpacity={isHovered || isSelected ? 0.8 : 0.3}
                  className="cursor-pointer transition-opacity"
                  onMouseEnter={() => setHoveredPath(pathId)}
                  onMouseLeave={() => setHoveredPath(null)}
                  onClick={() => setSelectedFlow({
                    from: flow.from,
                    to: flow.to,
                    outcome: flow.outcome,
                    examples: flow.examples,
                  })}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1, delay: i * 0.1 + 0.5 }}
                />
              </g>
            );
          })}

          {flowData.triggers.map((trigger) => (
            <g key={trigger.id}>
              <rect
                x="10"
                y={getTriggerY(trigger.id) - 15}
                width="90"
                height="30"
                rx="4"
                className="fill-slate-800 stroke-slate-700"
              />
              <text
                x="55"
                y={getTriggerY(trigger.id) + 4}
                textAnchor="middle"
                className="fill-slate-200 text-[10px]"
              >
                {trigger.label}
              </text>
            </g>
          ))}

          {flowData.distractions.map((distraction) => (
            <g key={distraction.id}>
              <rect
                x="210"
                y={getDistractionY(distraction.id) - 15}
                width="90"
                height="30"
                rx="4"
                fill={distraction.color}
                fillOpacity={0.2}
                stroke={distraction.color}
                strokeOpacity={0.5}
              />
              <text
                x="255"
                y={getDistractionY(distraction.id) + 4}
                textAnchor="middle"
                className="fill-slate-200 text-[10px]"
              >
                {distraction.label}
              </text>
            </g>
          ))}

          {flowData.outcomes.map((outcome) => (
            <g key={outcome.id}>
              <rect
                x="410"
                y={getOutcomeY(outcome.id) - 15}
                width="80"
                height="30"
                rx="4"
                fill={outcome.color}
                fillOpacity={0.2}
                stroke={outcome.color}
                strokeOpacity={0.5}
              />
              <text
                x="450"
                y={getOutcomeY(outcome.id) + 4}
                textAnchor="middle"
                className="fill-slate-200 text-[10px]"
              >
                {outcome.label}
              </text>
            </g>
          ))}
        </svg>

        <AnimatePresence>
          {selectedFlow && (
            <motion.div
              className="absolute bottom-0 left-0 right-0 bg-slate-800 rounded-lg p-4 border border-slate-700"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-sm font-medium text-slate-200">
                  {flowData.triggers.find(t => t.id === selectedFlow.from)?.label} → {' '}
                  {flowData.distractions.find(d => d.id === selectedFlow.to)?.label} → {' '}
                  {flowData.outcomes.find(o => o.id === selectedFlow.outcome)?.label}
                </h3>
                <button
                  onClick={() => setSelectedFlow(null)}
                  className="text-slate-400 hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-400 mb-2">Recent examples:</p>
              <ul className="space-y-1">
                {selectedFlow.examples.map((example, i) => (
                  <li key={i} className="text-xs text-slate-300 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                    {example}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-slate-800">
        <div className="flex items-center gap-2 text-xs">
          <div className="w-3 h-3 rounded bg-emerald-500" />
          <span className="text-slate-400">Healthy outcome</span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <div className="w-3 h-3 rounded bg-rose-500" />
          <span className="text-slate-400">Problematic</span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <div className="w-3 h-3 rounded bg-amber-500" />
          <span className="text-slate-400">Neutral</span>
        </div>
      </div>
    </motion.div>
  );
};
