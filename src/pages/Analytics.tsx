import { useState } from 'react';
import { Calendar, Download, FileText, Image, ChevronDown, Filter, ToggleLeft, ToggleRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { TemporalHeatmap } from '@/components/analytics/TemporalHeatmap';
import { TriggerAnalysis } from '@/components/analytics/TriggerAnalysis';
import { PsychologicalInsights } from '@/components/analytics/PsychologicalInsights';
import { PredictiveModeling } from '@/components/analytics/PredictiveModeling';
import { CorrelationExplorer } from '@/components/analytics/CorrelationExplorer';
import { RotatingInsights } from '@/components/analytics/RotatingInsights';
import { Sidebar } from '@/components/Sidebar';
import { MobileNav } from '@/components/MobileNav';
import { useSessionHistory } from '@/hooks/useSessionHistory';

const dateRangePresets = [
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'Last 90 days', value: '90d' },
  { label: 'This month', value: 'month' },
  { label: 'Custom', value: 'custom' },
];

const appTypes = ['Social Media', 'News', 'Gaming', 'Entertainment', 'Shopping'];

const Analytics = () => {
  const [dateRange, setDateRange] = useState('30d');
  const [selectedApps, setSelectedApps] = useState<string[]>(appTypes);
  const [showResistedOnly, setShowResistedOnly] = useState(false);
  const { sessions } = useSessionHistory();

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <MobileNav />
      {/* Sticky Header */}
      <div className="lg:ml-64 pt-16 lg:pt-0">
        <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border">
          <div className="max-w-[1600px] mx-auto px-6 py-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              {/* Title */}
              <div>
                <h1 className="text-2xl font-semibold text-foreground">Behavioral Analytics</h1>
                <p className="text-sm text-muted-foreground">Deep patterns. Clear insights.</p>
              </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Date Range */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2 bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800">
                    <Calendar className="w-4 h-4" />
                    {dateRangePresets.find(p => p.value === dateRange)?.label}
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-slate-900 border-slate-700">
                  {dateRangePresets.map((preset) => (
                    <DropdownMenuItem
                      key={preset.value}
                      onClick={() => setDateRange(preset.value)}
                      className="text-slate-200 focus:bg-slate-800"
                    >
                      {preset.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* App Filter */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2 bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800">
                    <Filter className="w-4 h-4" />
                    Apps ({selectedApps.length})
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-slate-900 border-slate-700">
                  {appTypes.map((app) => (
                    <DropdownMenuCheckboxItem
                      key={app}
                      checked={selectedApps.includes(app)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedApps([...selectedApps, app]);
                        } else {
                          setSelectedApps(selectedApps.filter(a => a !== app));
                        }
                      }}
                      className="text-slate-200 focus:bg-slate-800"
                    >
                      {app}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Toggles */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowResistedOnly(!showResistedOnly)}
                className={`gap-2 bg-slate-900 border-slate-700 hover:bg-slate-800 ${
                  showResistedOnly ? 'text-emerald-400 border-emerald-500/50' : 'text-slate-200'
                }`}
              >
                {showResistedOnly ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                Resisted only
              </Button>

              <DropdownMenuSeparator className="bg-slate-700 h-6 w-px" />

              {/* Export */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2 bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800">
                    <Download className="w-4 h-4" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-slate-900 border-slate-700">
                  <DropdownMenuItem className="text-slate-200 focus:bg-slate-800 gap-2">
                    <FileText className="w-4 h-4" /> CSV Data
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-slate-200 focus:bg-slate-800 gap-2">
                    <FileText className="w-4 h-4" /> PDF Report
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-slate-200 focus:bg-slate-800 gap-2">
                    <Image className="w-4 h-4" /> PNG Charts
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1600px] mx-auto px-6 py-8 space-y-8">
        {/* Rotating AI Insights */}
        <RotatingInsights />

        {/* Section 1: Temporal Heatmap */}
        <section aria-labelledby="heatmap-heading">
          <TemporalHeatmap sessions={sessions} />
        </section>

        {/* Section 2 & 3: Trigger Analysis + Psychological Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <TriggerAnalysis sessions={sessions} />
          </div>
          <div className="lg:col-span-1">
            <PsychologicalInsights sessions={sessions} />
          </div>
        </div>

        {/* Section 4: Predictive Modeling */}
        <section aria-labelledby="prediction-heading">
          <PredictiveModeling sessions={sessions} />
        </section>

        {/* Section 5: Correlation Explorer */}
        <section aria-labelledby="correlation-heading">
          <CorrelationExplorer sessions={sessions} />
        </section>
        </main>
      </div>
    </div>
  );
};

export default Analytics;
