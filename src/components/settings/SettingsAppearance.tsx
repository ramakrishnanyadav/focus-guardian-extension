import { motion } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { Sun, Moon, Monitor, Sparkles, GripVertical, LayoutGrid, LayoutList, Check } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useSettings } from "@/hooks/useSettings";

interface SettingsAppearanceProps {
  onSave: () => void;
}

const themes = [
  { id: "light" as const, label: "Light", icon: Sun },
  { id: "dark" as const, label: "Dark", icon: Moon },
  { id: "auto" as const, label: "Auto", icon: Monitor },
];

const accentColors = [
  { value: 'gold' as const, label: 'Gold', bgClass: 'bg-amber-500', ringClass: 'ring-amber-500' },
  { value: 'purple' as const, label: 'Purple', bgClass: 'bg-violet-500', ringClass: 'ring-violet-500' },
  { value: 'blue' as const, label: 'Blue', bgClass: 'bg-blue-500', ringClass: 'ring-blue-500' },
  { value: 'green' as const, label: 'Green', bgClass: 'bg-emerald-500', ringClass: 'ring-emerald-500' },
  { value: 'orange' as const, label: 'Orange', bgClass: 'bg-orange-500', ringClass: 'ring-orange-500' },
];

const dashboardWidgets = [
  { id: "streak", label: "Streak Counter" },
  { id: "charts", label: "Focus Charts" },
  { id: "insights", label: "AI Insights" },
  { id: "upcoming", label: "Upcoming Focus Blocks" },
  { id: "wins", label: "Recent Wins" },
];

export function SettingsAppearance({ onSave }: SettingsAppearanceProps) {
  const { theme, accentColor, effectiveTheme, setTheme, setAccentColor } = useTheme();
  const { settings, updateSettings, saving } = useSettings();

  const handleChange = async (updates: Parameters<typeof updateSettings>[0]) => {
    const success = await updateSettings(updates);
    if (success) onSave();
  };

  const toggleWidget = async (id: string) => {
    const currentWidgets = settings.dashboard_widgets || [];
    const newWidgets = currentWidgets.includes(id)
      ? currentWidgets.filter((w) => w !== id)
      : [...currentWidgets, id];
    await handleChange({ dashboard_widgets: newWidgets });
  };

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Appearance</h2>
        <p className="text-muted-foreground">
          Customize how the app looks and feels
        </p>
      </div>

      {/* Theme Mode */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Theme Mode</h3>
          <p className="text-sm text-muted-foreground">
            Choose your preferred color scheme
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {themes.map((t) => {
            const Icon = t.icon;
            return (
              <motion.button
                key={t.id}
                onClick={() => {
                  setTheme(t.id);
                  onSave();
                }}
                className={cn(
                  "relative flex flex-col items-center gap-3 p-5 rounded-xl border-2 transition-all",
                  theme === t.id
                    ? "border-primary bg-primary/10 shadow-lg shadow-primary/20"
                    : "border-border bg-card/50 hover:border-primary/50 hover:bg-card"
                )}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {theme === t.id && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-2 right-2"
                  >
                    <Check className="w-4 h-4 text-primary" />
                  </motion.div>
                )}
                <div className={cn(
                  "p-3 rounded-lg",
                  theme === t.id ? "bg-primary/20" : "bg-muted/50"
                )}>
                  <Icon className={cn(
                    "w-6 h-6",
                    theme === t.id ? "text-primary" : "text-muted-foreground"
                  )} />
                </div>
                <span className="text-sm font-medium text-foreground">{t.label}</span>
              </motion.button>
            );
          })}
        </div>
        
        {theme === 'auto' && (
          <p className="text-sm text-muted-foreground">
            Currently using <span className="font-medium text-foreground">{effectiveTheme}</span> theme based on your system preference.
          </p>
        )}
      </section>

      {/* Accent Color */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Accent Color</h3>
          <p className="text-sm text-muted-foreground">
            Choose your primary accent color
          </p>
        </div>

        <div className="flex gap-4">
          {accentColors.map(({ value, label, bgClass, ringClass }) => (
            <motion.button
              key={value}
              onClick={() => {
                setAccentColor(value);
                onSave();
              }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className={cn(
                "relative w-12 h-12 rounded-full transition-all duration-200",
                bgClass,
                accentColor === value 
                  ? `ring-4 ring-offset-4 ring-offset-background ${ringClass}` 
                  : 'hover:ring-2 hover:ring-offset-2 hover:ring-offset-background hover:ring-white/30'
              )}
              title={label}
            >
              {accentColor === value && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <Check className="w-6 h-6 text-white drop-shadow-lg" />
                </motion.div>
              )}
            </motion.button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Selected: <span className="font-medium text-foreground capitalize">{accentColor}</span>
        </p>
      </section>

      {/* Theme Preview */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Preview</h3>
          <p className="text-sm text-muted-foreground">
            See how your theme choices look
          </p>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold">FG</span>
            </div>
            <div>
              <p className="font-semibold text-foreground">Focus Guardian</p>
              <p className="text-sm text-muted-foreground">Your theme preview</p>
            </div>
          </div>
          
          <div className="flex gap-3">
            <button className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity">
              Primary Button
            </button>
            <button className="px-4 py-2 rounded-lg bg-secondary text-secondary-foreground font-medium text-sm hover:bg-secondary/80 transition-colors">
              Secondary
            </button>
            <button className="px-4 py-2 rounded-lg border border-border text-foreground font-medium text-sm hover:bg-muted/50 transition-colors">
              Outline
            </button>
          </div>

          <div className="flex gap-2">
            <span className="px-3 py-1 rounded-full bg-success/20 text-success text-xs font-medium">Success</span>
            <span className="px-3 py-1 rounded-full bg-destructive/20 text-destructive text-xs font-medium">Error</span>
            <span className="px-3 py-1 rounded-full bg-info/20 text-info text-xs font-medium">Info</span>
          </div>
        </div>
      </section>

      {/* Animations */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Animations</h3>
          <p className="text-sm text-muted-foreground">
            Control motion and animation intensity
          </p>
        </div>

        <div className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">Animation level</span>
              <span className="text-sm text-muted-foreground">
                {settings.animation_level < 30 ? "Reduced" : settings.animation_level < 70 ? "Moderate" : "Full"}
              </span>
            </div>
            <Slider
              value={[settings.animation_level]}
              onValueChange={(v) => handleChange({ animation_level: v[0] })}
              max={100}
              step={1}
              className="w-full"
              disabled={saving}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Reduced</span>
              <span>Full</span>
            </div>
            {settings.animation_level < 30 && (
              <p className="text-xs text-info">
                Respects prefers-reduced-motion for accessibility
              </p>
            )}
          </div>

          <Label className="flex items-center gap-3 p-4 rounded-xl bg-card/50 border border-border cursor-pointer">
            <Switch
              checked={settings.celebrations_enabled}
              onCheckedChange={(v) => handleChange({ celebrations_enabled: v })}
              disabled={saving}
            />
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <div>
                <span className="font-medium text-foreground">Celebration effects</span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Confetti on milestones, streak increments
                </p>
              </div>
            </div>
          </Label>
        </div>
      </section>

      {/* Dashboard Density */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Dashboard Layout</h3>
          <p className="text-sm text-muted-foreground">
            Control how much information is displayed at once
          </p>
        </div>

        <RadioGroup
          value={settings.dashboard_density}
          onValueChange={(v) => handleChange({ dashboard_density: v })}
          className="space-y-3"
          disabled={saving}
        >
          <Label className="flex items-center gap-3 p-4 rounded-xl bg-card/50 border border-border cursor-pointer [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/10">
            <RadioGroupItem value="comfortable" />
            <div className="flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-muted-foreground" />
              <div>
                <span className="font-medium text-foreground">Comfortable</span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Larger cards, more spacing, easier to scan
                </p>
              </div>
            </div>
          </Label>

          <Label className="flex items-center gap-3 p-4 rounded-xl bg-card/50 border border-border cursor-pointer [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/10">
            <RadioGroupItem value="compact" />
            <div className="flex items-center gap-2">
              <LayoutList className="w-4 h-4 text-muted-foreground" />
              <div>
                <span className="font-medium text-foreground">Compact</span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  More data per screen, denser layout
                </p>
              </div>
            </div>
          </Label>

          <Label className="flex items-center gap-3 p-4 rounded-xl bg-card/50 border border-border cursor-pointer [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/10">
            <RadioGroupItem value="custom" />
            <div className="flex items-center gap-2">
              <GripVertical className="w-4 h-4 text-muted-foreground" />
              <div>
                <span className="font-medium text-foreground">Custom</span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Choose which dashboard elements to show
                </p>
              </div>
            </div>
          </Label>
        </RadioGroup>

        {settings.dashboard_density === "custom" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="p-4 rounded-xl bg-card/50 border border-border space-y-4"
          >
            <p className="text-sm font-medium text-foreground">Show/hide dashboard elements</p>
            <div className="space-y-3">
              {dashboardWidgets.map((widget) => (
                <Label
                  key={widget.id}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <Checkbox
                    checked={settings.dashboard_widgets?.includes(widget.id)}
                    onCheckedChange={() => toggleWidget(widget.id)}
                    disabled={saving}
                  />
                  <span className="text-sm text-foreground">{widget.label}</span>
                </Label>
              ))}
            </div>
          </motion.div>
        )}
      </section>

      <div className="pt-4 border-t border-border">
        <p className="text-sm text-muted-foreground">
          Theme preferences are saved automatically and persist across sessions.
        </p>
      </div>
    </div>
  );
}