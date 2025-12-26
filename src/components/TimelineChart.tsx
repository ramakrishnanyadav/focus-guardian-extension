import { useMemo, useState, useEffect } from 'react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceDot,
} from 'recharts';
import { initDatabase, aggregateDailyStats } from '@/lib/storage';

interface TimelineChartProps {
  timeRange: '7D' | '30D' | '90D' | 'ALL';
}

interface ChartDataPoint {
  date: string;
  distractions: number;
  focusHours: number;
  milestone: number | null;
  context: string | null;
}

const TimelineChart = ({ timeRange }: TimelineChartProps) => {
  const [data, setData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);

  const days = useMemo(() => {
    return timeRange === '7D' ? 7 : timeRange === '30D' ? 30 : timeRange === '90D' ? 90 : 180;
  }, [timeRange]);

  useEffect(() => {
    const loadRealData = async () => {
      setLoading(true);
      try {
        await initDatabase();
        const chartData: ChartDataPoint[] = [];
        const now = new Date();

        for (let i = days - 1; i >= 0; i--) {
          const date = new Date(now);
          date.setDate(date.getDate() - i);
          const dateStr = date.toISOString().split('T')[0];
          
          const stats = await aggregateDailyStats(dateStr);
          
          // Determine if this is a milestone (e.g., high focus day or streak milestone)
          const isMilestone = stats.focusMinutes >= 240; // 4+ hours is a milestone
          
          chartData.push({
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            distractions: stats.totalInterventions,
            focusHours: parseFloat((stats.focusMinutes / 60).toFixed(1)),
            milestone: isMilestone ? stats.focusMinutes / 60 : null,
            context: stats.topDistraction 
              ? `Top distraction: ${stats.topDistraction}`
              : null,
          });
        }
        
        setData(chartData);
      } catch (err) {
        console.error('Failed to load timeline data:', err);
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    loadRealData();
  }, [days]);

  const displayData = useMemo(() => {
    if (timeRange === '7D') return data;
    if (timeRange === '30D') return data.filter((_, i) => i % 3 === 0);
    return data.filter((_, i) => i % 7 === 0);
  }, [data, timeRange]);

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center text-muted-foreground">
        Loading data...
      </div>
    );
  }

  if (data.length === 0 || data.every(d => d.distractions === 0 && d.focusHours === 0)) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center text-muted-foreground gap-2">
        <p>No data yet</p>
        <p className="text-sm">Start using the extension to see your behavioral timeline</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={displayData} margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
        <defs>
          <linearGradient id="distractionsGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(350, 90%, 55%)" stopOpacity={0.8} />
            <stop offset="100%" stopColor="hsl(350, 90%, 55%)" stopOpacity={0.3} />
          </linearGradient>
          <linearGradient id="focusGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0.8} />
            <stop offset="100%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0.2} />
          </linearGradient>
        </defs>
        
        <CartesianGrid 
          strokeDasharray="3 3" 
          stroke="hsl(270, 30%, 25%)" 
          opacity={0.3}
          vertical={false}
        />
        
        <XAxis 
          dataKey="date" 
          stroke="hsl(215, 20%, 65%)"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          dy={10}
        />
        
        <YAxis 
          yAxisId="left"
          stroke="hsl(215, 20%, 65%)"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          dx={-10}
          label={{ 
            value: 'Distractions', 
            angle: -90, 
            position: 'insideLeft',
            style: { fill: 'hsl(215, 20%, 65%)', fontSize: 10 }
          }}
        />
        
        <YAxis 
          yAxisId="right"
          orientation="right"
          stroke="hsl(215, 20%, 65%)"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          dx={10}
          label={{ 
            value: 'Focus (hrs)', 
            angle: 90, 
            position: 'insideRight',
            style: { fill: 'hsl(215, 20%, 65%)', fontSize: 10 }
          }}
        />
        
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(270, 50%, 10%)',
            border: '1px solid hsl(270, 30%, 25%)',
            borderRadius: '12px',
            padding: '12px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          }}
          labelStyle={{ color: 'hsl(210, 40%, 98%)', fontWeight: 600, marginBottom: 8 }}
          itemStyle={{ color: 'hsl(215, 20%, 65%)', fontSize: 12 }}
          formatter={(value: number, name: string, props: any) => {
            const context = props.payload?.context;
            return [
              <span key={name}>
                {name === 'distractions' ? `${value} blocked` : `${value}h focused`}
                {context && (
                  <span className="block text-xs text-primary mt-1 italic">
                    "{context}"
                  </span>
                )}
              </span>,
              name === 'distractions' ? 'Distractions' : 'Focus Time'
            ];
          }}
        />
        
        <Bar 
          yAxisId="left"
          dataKey="distractions" 
          fill="url(#distractionsGradient)"
          radius={[4, 4, 0, 0]}
          maxBarSize={40}
        />
        
        <Line 
          yAxisId="right"
          type="monotone" 
          dataKey="focusHours" 
          stroke="hsl(160, 84%, 39%)"
          strokeWidth={3}
          dot={false}
          activeDot={{ 
            r: 6, 
            fill: 'hsl(160, 84%, 39%)',
            stroke: 'hsl(var(--foreground))',
            strokeWidth: 2,
          }}
        />
        
        {/* Milestone markers */}
        {displayData.map((entry, index) => 
          entry.milestone ? (
            <ReferenceDot
              key={index}
              x={entry.date}
              y={entry.milestone}
              yAxisId="right"
              r={8}
              fill="hsl(35, 95%, 55%)"
              stroke="hsl(var(--foreground))"
              strokeWidth={2}
            />
          ) : null
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
};

export default TimelineChart;
