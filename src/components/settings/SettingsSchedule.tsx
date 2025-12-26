import { useMemo } from "react";
import { motion } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Sun, Moon, Coffee, GraduationCap, Briefcase } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";

interface SettingsScheduleProps {
  onSave: () => void;
}

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hours = Array.from({ length: 24 }, (_, i) => i);

const templates = [
  { id: "morning", label: "Morning Person", icon: Sun, hours: [5, 6, 7, 8, 9] },
  { id: "night", label: "Night Owl", icon: Moon, hours: [20, 21, 22, 23, 0] },
  { id: "professional", label: "9-5 Professional", icon: Briefcase, hours: [9, 10, 11, 14, 15, 16] },
  { id: "student", label: "Student", icon: GraduationCap, hours: [10, 11, 14, 15, 19, 20] },
];

export function SettingsSchedule({ onSave }: SettingsScheduleProps) {
  const { settings, updateSettings, saving } = useSettings();

  // Parse focus blocks from settings (stored as JSON)
  const focusBlocks = useMemo(() => {
    const blocks: Record<string, Set<number>> = {};
    days.forEach(day => {
      const dayHours = settings.focus_blocks?.[day] || [];
      blocks[day] = new Set(dayHours);
    });
    return blocks;
  }, [settings.focus_blocks]);

  const handleChange = async (updates: Parameters<typeof updateSettings>[0]) => {
    const success = await updateSettings(updates);
    if (success) onSave();
  };

  const toggleCell = async (day: string, hour: number) => {
    const newBlocks = { ...settings.focus_blocks };
    const dayHours = newBlocks[day] ? [...newBlocks[day]] : [];
    
    const index = dayHours.indexOf(hour);
    if (index > -1) {
      dayHours.splice(index, 1);
    } else {
      dayHours.push(hour);
    }
    
    newBlocks[day] = dayHours.sort((a, b) => a - b);
    await handleChange({ focus_blocks: newBlocks });
  };

  const applyTemplate = async (template: typeof templates[0]) => {
    const newBlocks: Record<string, number[]> = {};
    days.forEach((day) => {
      if (day !== "Sat" && day !== "Sun") {
        newBlocks[day] = [...template.hours];
      } else {
        newBlocks[day] = [];
      }
    });
    await handleChange({ focus_blocks: newBlocks });
  };

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Schedule</h2>
        <p className="text-muted-foreground">
          Set your focus blocks and break preferences
        </p>
      </div>

      {/* Focus Blocks */}
      <section className="space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-semibold text-foreground">Focus Blocks</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
              Visual Only
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Mark your deep focus hours (not enforced yet - coming soon)
          </p>
        </div>

        {/* Templates */}
        <div className="flex flex-wrap gap-2">
          {templates.map((template) => (
            <Button
              key={template.id}
              variant="outline"
              size="sm"
              onClick={() => applyTemplate(template)}
              className="gap-2"
              disabled={saving}
            >
              <template.icon className="w-4 h-4" />
              {template.label}
            </Button>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            {/* Hour labels */}
            <div className="flex mb-2">
              <div className="w-12" />
              {hours.filter((h) => h % 3 === 0).map((hour) => (
                <div
                  key={hour}
                  className="flex-1 text-xs text-muted-foreground text-center"
                >
                  {hour.toString().padStart(2, "0")}
                </div>
              ))}
            </div>

            {/* Grid */}
            <div className="space-y-1">
              {days.map((day) => (
                <div key={day} className="flex items-center gap-2">
                  <div className="w-10 text-sm font-medium text-muted-foreground">{day}</div>
                  <div className="flex-1 flex gap-px">
                    {hours.map((hour) => {
                      const isActive = focusBlocks[day]?.has(hour);
                      return (
                        <motion.button
                          key={hour}
                          className={cn(
                            "flex-1 h-8 rounded-sm transition-colors cursor-pointer select-none",
                            isActive
                              ? "bg-success/60 hover:bg-success/80"
                              : "bg-muted/30 hover:bg-muted/50"
                          )}
                          onClick={() => toggleCell(day, hour)}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          disabled={saving}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-success/60" />
                <span className="text-xs text-muted-foreground">Deep Focus</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-muted/30" />
                <span className="text-xs text-muted-foreground">Flexible Time</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Break Reminders */}
      <section className="space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-semibold text-foreground">Break Reminders</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
              Coming Soon
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Stay refreshed with timely break suggestions (not yet active)
          </p>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Coffee className="w-5 h-5 text-primary" />
                <span className="font-medium text-foreground">Remind me to take breaks</span>
              </div>
              <Switch
                checked={settings.break_reminders_enabled}
                onCheckedChange={(v) => handleChange({ break_reminders_enabled: v })}
                disabled={saving}
              />
            </div>

            {settings.break_reminders_enabled && (
              <div className="ml-8 space-y-4">
                <div className="flex items-center gap-4">
                  <Label className="text-sm text-foreground">Every</Label>
                  <Select
                    value={settings.break_frequency.toString()}
                    onValueChange={(v) => handleChange({ break_frequency: parseInt(v) })}
                    disabled={saving}
                  >
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 min</SelectItem>
                      <SelectItem value="45">45 min</SelectItem>
                      <SelectItem value="60">60 min</SelectItem>
                      <SelectItem value="90">90 min</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-4">
                  <Label className="text-sm text-foreground">Break type</Label>
                  <Select
                    value={settings.break_type}
                    onValueChange={(v) => handleChange({ break_type: v })}
                    disabled={saving}
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="micro">Quick (5 min)</SelectItem>
                      <SelectItem value="full">Regular (15 min)</SelectItem>
                      <SelectItem value="lunch">Long (45 min)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-4">
                  <Label className="text-sm text-foreground">Reminder style</Label>
                  <Select
                    value={settings.break_strictness}
                    onValueChange={(v) => handleChange({ break_strictness: v })}
                    disabled={saving}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gentle">Gentle nudge</SelectItem>
                      <SelectItem value="enforced">Persistent reminder</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Moon className="w-5 h-5 text-energy" />
                <div>
                  <span className="font-medium text-foreground">End-of-day wind-down</span>
                  <p className="text-xs text-muted-foreground mt-1">
                    Dim UI colors and suggest wrapping up for the day
                  </p>
                </div>
              </div>
              <Switch
                checked={settings.wind_down_enabled}
                onCheckedChange={(v) => handleChange({ wind_down_enabled: v })}
                disabled={saving}
              />
            </div>

            {settings.wind_down_enabled && (
              <div className="ml-8">
                <Label className="text-sm text-foreground">Start time</Label>
                <Input
                  type="time"
                  value={settings.wind_down_time}
                  onChange={(e) => handleChange({ wind_down_time: e.target.value })}
                  className="mt-1 w-32"
                  disabled={saving}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Work Hours */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Work Hours</h3>
          <p className="text-sm text-muted-foreground">
            Define your typical working hours for smarter interventions
          </p>
        </div>

        <div className="p-4 rounded-xl bg-card/50 border border-border space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground">Use work schedule</span>
            <Switch
              checked={settings.schedule_enabled}
              onCheckedChange={(v) => handleChange({ schedule_enabled: v })}
              disabled={saving}
            />
          </div>

          {settings.schedule_enabled && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Start</Label>
                  <Input
                    type="time"
                    value={settings.work_start}
                    onChange={(e) => handleChange({ work_start: e.target.value })}
                    className="mt-1 w-28"
                    disabled={saving}
                  />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">End</Label>
                  <Input
                    type="time"
                    value={settings.work_end}
                    onChange={(e) => handleChange({ work_end: e.target.value })}
                    className="mt-1 w-28"
                    disabled={saving}
                  />
                </div>
              </div>

              <div>
                <Label className="text-sm text-muted-foreground mb-2 block">Work days</Label>
                <div className="flex flex-wrap gap-2">
                  {["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((day) => (
                    <Button
                      key={day}
                      variant={settings.work_days?.includes(day) ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        const currentDays = settings.work_days || [];
                        const newDays = currentDays.includes(day)
                          ? currentDays.filter(d => d !== day)
                          : [...currentDays, day];
                        handleChange({ work_days: newDays });
                      }}
                      disabled={saving}
                      className="capitalize"
                    >
                      {day}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}