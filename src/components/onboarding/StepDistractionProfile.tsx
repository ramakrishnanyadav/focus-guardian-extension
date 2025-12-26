import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, X, Sun, Sunset, Moon, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useOnboarding } from '@/contexts/OnboardingContext';
import type { OnboardingData } from '@/pages/Onboarding';

const popularApps = [
  { name: 'Instagram', domain: 'instagram.com', avgTime: 52, color: '#E1306C' },
  { name: 'Twitter/X', domain: 'twitter.com', avgTime: 45, color: '#1DA1F2' },
  { name: 'TikTok', domain: 'tiktok.com', avgTime: 68, color: '#010101' },
  { name: 'YouTube', domain: 'youtube.com', avgTime: 74, color: '#FF0000' },
  { name: 'Reddit', domain: 'reddit.com', avgTime: 42, color: '#FF4500' },
  { name: 'Facebook', domain: 'facebook.com', avgTime: 38, color: '#1877F2' },
  { name: 'News Sites', domain: 'news.ycombinator.com', avgTime: 25, color: '#6B7280' },
  { name: 'Netflix', domain: 'netflix.com', avgTime: 65, color: '#E50914' },
  { name: 'Twitch', domain: 'twitch.tv', avgTime: 55, color: '#9146FF' },
  { name: 'Discord', domain: 'discord.com', avgTime: 35, color: '#5865F2' },
];

const hours = Array.from({ length: 24 }, (_, i) => i);

interface StepDistractionProfileProps {
  data: OnboardingData;
  updateData: (updates: Partial<OnboardingData>) => void;
  onNext: () => void;
}

export const StepDistractionProfile = ({ data, updateData, onNext }: StepDistractionProfileProps) => {
  const { userData, updateUserData } = useOnboarding();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [customSite, setCustomSite] = useState('');
  const [selectedApps, setSelectedApps] = useState<{ name: string; domain: string; time: number }[]>(
    userData.distractionApps.length > 0 ? userData.distractionApps : data.distractionApps.map(a => ({
      ...a,
      domain: popularApps.find(p => p.name === a.name)?.domain || a.name.toLowerCase().replace(/\s+/g, '') + '.com'
    }))
  );
  const [vulnerableHours, setVulnerableHours] = useState<number[]>(
    userData.vulnerableHours.length > 0 ? userData.vulnerableHours : data.vulnerableHours
  );

  // Pre-populate with suggestions from context
  useEffect(() => {
    if (userData.suggestedApps.length > 0 && selectedApps.length === 0) {
      const suggested = userData.suggestedApps
        .map(domain => {
          const app = popularApps.find(p => p.domain === domain);
          return app ? { name: app.name, domain: app.domain, time: app.avgTime } : null;
        })
        .filter(Boolean) as { name: string; domain: string; time: number }[];
      
      if (suggested.length > 0) {
        setSelectedApps(suggested);
      }
    }
  }, [userData.suggestedApps]);

  const filteredApps = useMemo(() => {
    return popularApps.filter(
      (app) =>
        (app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
         app.domain.toLowerCase().includes(searchQuery.toLowerCase())) &&
        !selectedApps.find((s) => s.domain === app.domain)
    );
  }, [searchQuery, selectedApps]);

  const addApp = (app: typeof popularApps[0]) => {
    setSelectedApps((prev) => [...prev, { name: app.name, domain: app.domain, time: app.avgTime }]);
    setSearchQuery('');
  };

  const addCustomSite = () => {
    if (!customSite.trim()) return;
    
    // Clean and validate domain
    let domain = customSite.trim().toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
    
    if (!domain.includes('.')) {
      domain = domain + '.com';
    }
    
    if (selectedApps.find(a => a.domain === domain)) return;
    
    setSelectedApps(prev => [...prev, { 
      name: domain.split('.')[0].charAt(0).toUpperCase() + domain.split('.')[0].slice(1),
      domain,
      time: 30
    }]);
    setCustomSite('');
  };

  const removeApp = (domain: string) => {
    setSelectedApps((prev) => prev.filter((a) => a.domain !== domain));
  };

  const updateAppTime = (domain: string, time: number) => {
    setSelectedApps((prev) =>
      prev.map((a) => (a.domain === domain ? { ...a, time } : a))
    );
  };

  const toggleHour = (hour: number) => {
    setVulnerableHours((prev) =>
      prev.includes(hour) ? prev.filter((h) => h !== hour) : [...prev, hour]
    );
  };

  const setTimeRange = (start: number, end: number) => {
    const range = [];
    for (let i = start; i <= end; i++) {
      range.push(i);
    }
    setVulnerableHours(range);
  };

  const totalTime = selectedApps.reduce((sum, app) => sum + app.time, 0);
  const weeklyHours = Math.round((totalTime / 60) * 7 * 10) / 10;

  const pieData = selectedApps.map((app) => ({
    name: app.name,
    value: app.time,
    color: popularApps.find((p) => p.domain === app.domain)?.color || '#6B7280',
  }));

  const handleContinue = async () => {
    const blockedSites = selectedApps.map(a => a.domain);
    const dailyTimeEstimates = Object.fromEntries(
      selectedApps.map(a => [a.domain, a.time])
    );

    // Save to persistent context
    await updateUserData({
      distractionApps: selectedApps,
      blockedSites,
      dailyTimeEstimates,
      potentialDailySavings: totalTime,
      vulnerableHours,
      onboardingStep: 3,
    });

    // Update local state
    updateData({ 
      distractionApps: selectedApps.map(a => ({ name: a.name, time: a.time })),
      vulnerableHours 
    });
    onNext();
  };

  const canContinue = selectedApps.length > 0;

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <motion.div
        className="text-center mb-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
          Your Distraction Profile
        </h1>
        <p className="text-muted-foreground text-lg">
          Be honest with yourself. Self-awareness is the first step to change.
        </p>
      </motion.div>

      {/* Impact display */}
      {totalTime > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8 p-6 rounded-2xl bg-primary/10 border-2 border-primary/30"
        >
          <div className="text-center">
            <div className="text-5xl font-bold text-primary mb-2">
              {totalTime} minutes/day
            </div>
            <p className="text-lg mb-4 text-foreground">
              That's <strong>{weeklyHours} hours per week</strong> you could reclaim
            </p>
            <div className="flex justify-center gap-6 text-sm text-muted-foreground">
              <span>📚 {Math.floor(weeklyHours / 4)} books/month</span>
              <span>🏃 {Math.floor(weeklyHours / 2)} workouts/week</span>
              <span>💻 {Math.floor(weeklyHours / 10)} courses/year</span>
            </div>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: App selection */}
        <motion.div
          className="bg-card/50 rounded-2xl border border-border p-6"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h3 className="font-semibold text-foreground mb-4">What pulls your attention?</h3>

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search apps..."
              className="pl-10"
            />
          </div>

          {/* Suggestions */}
          {searchQuery && (
            <div className="space-y-1 mb-4 max-h-32 overflow-y-auto">
              {filteredApps.slice(0, 5).map((app) => (
                <button
                  key={app.domain}
                  onClick={() => addApp(app)}
                  className="w-full text-left px-3 py-2 rounded-lg bg-muted/50 hover:bg-muted text-foreground text-sm transition-colors"
                >
                  {app.name}
                  <span className="text-muted-foreground ml-2">avg {app.avgTime} min/day</span>
                </button>
              ))}
            </div>
          )}

          {/* Quick add buttons */}
          {!searchQuery && (
            <div className="flex flex-wrap gap-2 mb-4">
              {popularApps.slice(0, 6).map((app) => {
                const isAdded = selectedApps.find((s) => s.domain === app.domain);
                return (
                  <button
                    key={app.domain}
                    onClick={() => !isAdded && addApp(app)}
                    disabled={!!isAdded}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      isAdded
                        ? 'bg-primary/20 text-primary'
                        : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {isAdded ? <Check className="w-3 h-3 inline mr-1" /> : '+ '}
                    {app.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Custom site input */}
          <div className="mb-4 p-3 border border-dashed border-border rounded-lg">
            <label className="block text-xs font-medium text-muted-foreground mb-2">
              Add custom website:
            </label>
            <div className="flex gap-2">
              <Input
                value={customSite}
                onChange={(e) => setCustomSite(e.target.value)}
                placeholder="example.com"
                className="flex-1 text-sm"
                onKeyPress={(e) => e.key === 'Enter' && addCustomSite()}
              />
              <Button onClick={addCustomSite} size="sm" variant="secondary">
                Add
              </Button>
            </div>
          </div>

          {/* Selected apps with sliders */}
          <div className="space-y-4 max-h-48 overflow-y-auto">
            {selectedApps.map((app) => (
              <div key={app.domain} className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <div>
                      <span className="text-sm text-foreground">{app.name}</span>
                      <span className="text-xs text-muted-foreground ml-2">{app.domain}</span>
                    </div>
                    <button
                      onClick={() => removeApp(app.domain)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <Slider
                      value={[app.time]}
                      onValueChange={([val]) => updateAppTime(app.domain, val)}
                      min={5}
                      max={180}
                      step={5}
                      className="flex-1"
                    />
                    <span className="text-xs text-muted-foreground w-16">{app.time} min</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Center: Pie chart */}
        <motion.div
          className="bg-card/50 rounded-2xl border border-border p-6 flex flex-col items-center justify-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="w-full h-48">
            {selectedApps.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => [`${value} min/day`, '']}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                Add apps to see your attention pie
              </div>
            )}
          </div>

          {/* Stats */}
          {selectedApps.length > 0 && (
            <div className="text-center mt-4">
              <p className="text-2xl font-bold text-foreground">
                {Math.round(totalTime / 60 * 10) / 10}h <span className="text-sm font-normal text-muted-foreground">/day</span>
              </p>
              <p className="text-sm text-muted-foreground">{weeklyHours} hours/week at risk</p>
              <p className="text-xs text-success mt-2">
                That's {Math.floor(weeklyHours / 4)} books or {Math.floor(weeklyHours / 2)} workouts!
              </p>
            </div>
          )}
        </motion.div>

        {/* Right: Vulnerable hours */}
        <motion.div
          className="bg-card/50 rounded-2xl border border-border p-6 overflow-hidden"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h3 className="font-semibold text-foreground mb-4 text-sm md:text-base">When are you most vulnerable?</h3>

          {/* Quick select buttons */}
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => setTimeRange(6, 11)}
              className="flex-1 min-w-[80px] flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs hover:bg-amber-500/20 transition-colors"
            >
              <Sun className="w-3 h-3 shrink-0" /> <span className="truncate">Morning</span>
            </button>
            <button
              onClick={() => setTimeRange(12, 17)}
              className="flex-1 min-w-[80px] flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-500 text-xs hover:bg-orange-500/20 transition-colors"
            >
              <Sunset className="w-3 h-3 shrink-0" /> <span className="truncate">Afternoon</span>
            </button>
            <button
              onClick={() => setTimeRange(18, 23)}
              className="flex-1 min-w-[80px] flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-500 text-xs hover:bg-indigo-500/20 transition-colors"
            >
              <Moon className="w-3 h-3 shrink-0" /> <span className="truncate">Evening</span>
            </button>
          </div>

          {/* 24-hour grid */}
          <div className="grid grid-cols-6 gap-1 w-full">
            {hours.map((hour) => {
              const isSelected = vulnerableHours.includes(hour);
              return (
                <button
                  key={hour}
                  onClick={() => toggleHour(hour)}
                  className={`
                    aspect-square rounded text-[10px] sm:text-xs font-mono transition-all min-w-0
                    ${isSelected
                      ? 'bg-destructive text-destructive-foreground'
                      : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                    }
                  `}
                >
                  {hour.toString().padStart(2, '0')}
                </button>
              );
            })}
          </div>

          <p className="text-xs text-muted-foreground mt-3 text-center">
            Click hours to mark as vulnerable times
          </p>

          {vulnerableHours.length > 0 && (
            <p className="text-sm text-destructive mt-3 text-center">
              {vulnerableHours.length} hours/day need protection
            </p>
          )}
        </motion.div>
      </div>

      {/* Continue button */}
      <motion.div
        className="flex justify-center mt-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <Button
          onClick={handleContinue}
          disabled={!canContinue}
          size="lg"
          className={`
            px-12 py-6 text-lg font-semibold rounded-full transition-all
            ${canContinue
              ? 'bg-gradient-to-r from-primary to-orange hover:shadow-lg hover:shadow-primary/25'
              : 'bg-muted text-muted-foreground'
            }
          `}
        >
          Continue ({selectedApps.length} sites selected)
        </Button>
      </motion.div>
    </div>
  );
};
