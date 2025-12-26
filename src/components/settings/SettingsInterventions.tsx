import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, Bot, Brain, MessageCircle, Eye, Search, Music, Map, Heart, Phone } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";

interface SettingsInterventionsProps {
  onSave: () => void;
}

const frictionLevels = [
  { 
    id: "gentle", 
    label: "Gentle", 
    description: "Quick 3-second pause with a simple reminder. Easy to continue if you really need to.",
    example: "Shows: 'Is this important right now?' then lets you proceed"
  },
  { 
    id: "moderate", 
    label: "Moderate", 
    description: "5-second wait with a question to help you think. Good balance of protection and flexibility.",
    example: "Shows: 'What were you working on?' - makes you reflect before continuing"
  },
  { 
    id: "strict", 
    label: "Strict", 
    description: "10-second pause with breathing exercise. Strongest protection against impulse distractions.",
    example: "Shows: Calming breath animation - gives your brain time to reconsider"
  },
];

const blacklistApps = [
  { id: "music", label: "Music Apps", icon: Music },
  { id: "maps", label: "Maps", icon: Map },
  { id: "health", label: "Health", icon: Heart },
  { id: "emergency", label: "Emergency", icon: Phone },
];

export function SettingsInterventions({ onSave }: SettingsInterventionsProps) {
  const { settings, updateSettings, saving } = useSettings();
  const [showPreview, setShowPreview] = useState(false);
  const [blacklist, setBlacklist] = useState(["music", "maps"]);
  const [searchQuery, setSearchQuery] = useState("");

  const handleChange = async (updates: Parameters<typeof updateSettings>[0]) => {
    const success = await updateSettings(updates);
    if (success) onSave();
  };

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Focus Interventions</h2>
        <p className="text-muted-foreground">
          Control how and when focus interventions appear
        </p>
      </div>

      {/* Friction Levels */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Friction Levels</h3>
          <p className="text-sm text-muted-foreground">
            How much should we slow you down before opening distracting apps? Higher friction = stronger protection against impulse browsing.
          </p>
        </div>

        <div className="space-y-4">
          <Slider
            value={[settings.friction_level]}
            onValueChange={(v) => handleChange({ friction_level: v[0] })}
            max={2}
            step={1}
            className="w-full"
            disabled={saving}
          />
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {frictionLevels.map((level, index) => (
              <motion.div
                key={level.id}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer ${
                  settings.friction_level === index
                    ? "border-primary bg-primary/10"
                    : "border-border bg-card/50 hover:border-muted-foreground/30"
                }`}
                onClick={() => handleChange({ friction_level: index })}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <h4 className="font-semibold text-foreground">{level.label}</h4>
                <p className="text-sm text-muted-foreground mt-1">{level.description}</p>
                <p className="text-xs text-primary/80 mt-2 italic">{level.example}</p>
              </motion.div>
            ))}
          </div>

          <Button 
            variant="outline" 
            size="sm" 
            className="mt-2"
            onClick={() => setShowPreview(true)}
          >
            <Eye className="w-4 h-4 mr-2" />
            Preview Intervention
          </Button>
        </div>
      </section>

      {/* Intervention Preview Modal */}
      <AnimatePresence>
        {showPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowPreview(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-card border border-border rounded-2xl p-8 max-w-md w-full text-center space-y-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-6xl">⏸️</div>
              <h3 className="text-xl font-bold text-foreground">
                {settings.friction_level === 0 && "Is this important right now?"}
                {settings.friction_level === 1 && "What were you working on?"}
                {settings.friction_level === 2 && "Take a breath..."}
              </h3>
              <p className="text-muted-foreground">
                {settings.friction_level === 0 && "A quick pause to check in with yourself."}
                {settings.friction_level === 1 && "Reflect on your current task before switching."}
                {settings.friction_level === 2 && "Let's slow down and breathe together."}
              </p>
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                {settings.friction_level === 0 && "3 second pause"}
                {settings.friction_level === 1 && "5 second pause"}
                {settings.friction_level === 2 && "10 second pause with breathing"}
              </div>
              <Button onClick={() => setShowPreview(false)}>Close Preview</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Intervention Triggers */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">When to Show Interventions</h3>
          <p className="text-sm text-muted-foreground">
            Choose when you want to be reminded to stay focused
          </p>
        </div>

        <div className="space-y-4">
          {/* Opening App Trigger */}
          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={settings.trigger_opening_app}
                  onCheckedChange={(v) => handleChange({ trigger_opening_app: v })}
                  disabled={saving}
                />
                <span className="font-medium text-foreground">Opening a distracting app</span>
              </Label>
            </div>
            {settings.trigger_opening_app && (
              <div className="ml-10">
                <Select
                  value={settings.app_frequency}
                  onValueChange={(v) => handleChange({ app_frequency: v })}
                  disabled={saving}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="once-per-hour">Once per hour</SelectItem>
                    <SelectItem value="every-time">Every time</SelectItem>
                    <SelectItem value="after-3">After 3 opens</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Scrolling Past Trigger */}
          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={settings.trigger_scrolling_past}
                  onCheckedChange={(v) => handleChange({ trigger_scrolling_past: v })}
                  disabled={saving}
                />
                <span className="font-medium text-foreground">Scrolling past time limit</span>
              </Label>
            </div>
            {settings.trigger_scrolling_past && (
              <div className="ml-10 flex items-center gap-2">
                <Input
                  type="number"
                  value={settings.time_limit}
                  onChange={(e) => handleChange({ time_limit: parseInt(e.target.value) || 15 })}
                  className="w-20"
                  disabled={saving}
                />
                <span className="text-sm text-muted-foreground">minutes</span>
              </div>
            )}
          </div>

          {/* During Focus Trigger */}
          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={settings.trigger_during_focus}
                  onCheckedChange={(v) => handleChange({ trigger_during_focus: v })}
                  disabled={saving}
                />
                <span className="font-medium text-foreground">During focus hours</span>
              </Label>
            </div>
            {settings.trigger_during_focus && (
              <div className="ml-10">
                <Select
                  value={settings.focus_strictness}
                  onValueChange={(v) => handleChange({ focus_strictness: v })}
                  disabled={saving}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="remind">Remind gently</SelectItem>
                    <SelectItem value="warn">Show warning</SelectItem>
                    <SelectItem value="block">Strong intervention</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Extended Session Trigger */}
          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={settings.trigger_extended_session}
                  onCheckedChange={(v) => handleChange({ trigger_extended_session: v })}
                  disabled={saving}
                />
                <span className="font-medium text-foreground">After extended session</span>
              </Label>
            </div>
            {settings.trigger_extended_session && (
              <div className="ml-10 flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Show break suggestion after</span>
                <Input
                  type="number"
                  value={settings.break_after}
                  onChange={(e) => handleChange({ break_after: parseInt(e.target.value) || 45 })}
                  className="w-20"
                  disabled={saving}
                />
                <span className="text-sm text-muted-foreground">minutes</span>
              </div>
            )}
          </div>

          {/* Procrastination Trigger */}
          <div className="p-4 rounded-xl bg-card/50 border border-border">
            <Label className="flex items-center gap-2 cursor-pointer">
              <Switch
                checked={settings.trigger_procrastination}
                onCheckedChange={(v) => handleChange({ trigger_procrastination: v })}
                disabled={saving}
              />
              <div>
                <span className="font-medium text-foreground">Detected procrastination pattern</span>
                <p className="text-xs text-muted-foreground">When opening 3+ different apps in 5 minutes</p>
              </div>
            </Label>
          </div>
        </div>
      </section>

      {/* Response Personalization */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Smart Adjustments</h3>
          <p className="text-sm text-muted-foreground">
            Let the app learn from your patterns to help you better
          </p>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <Bot className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <span className="font-medium text-foreground">Adaptive difficulty</span>
                  <p className="text-xs text-muted-foreground mt-1">
                    Increase friction after multiple skipped interventions
                  </p>
                </div>
              </div>
              <Switch
                checked={settings.adaptive_enabled}
                onCheckedChange={(v) => handleChange({ adaptive_enabled: v })}
                disabled={saving}
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <Brain className="w-5 h-5 text-energy mt-0.5" />
                <div>
                  <span className="font-medium text-foreground">Context awareness</span>
                  <p className="text-xs text-muted-foreground mt-1">
                    Adjust interventions based on time of day and recent activity
                  </p>
                </div>
              </div>
              <Switch
                checked={settings.context_awareness}
                onCheckedChange={(v) => handleChange({ context_awareness: v })}
                disabled={saving}
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-card/50 border border-border">
            <div className="flex items-start gap-3">
              <MessageCircle className="w-5 h-5 text-accent mt-0.5" />
              <div className="flex-1">
                <span className="font-medium text-foreground">Message tone</span>
                <p className="text-xs text-muted-foreground mt-1 mb-3">
                  How should interventions speak to you?
                </p>
                <Select
                  value={settings.language_style}
                  onValueChange={(v) => handleChange({ language_style: v })}
                  disabled={saving}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="supportive">Supportive & encouraging</SelectItem>
                    <SelectItem value="direct">Direct & to the point</SelectItem>
                    <SelectItem value="humorous">Light & humorous</SelectItem>
                    <SelectItem value="minimal">Minimal text only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Never Interrupt */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Never Interrupt</h3>
          <p className="text-sm text-muted-foreground">
            Apps that should never trigger interventions
          </p>
        </div>

        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search apps to add..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {blacklistApps
              .filter((app) => blacklist.includes(app.id))
              .map((app) => (
                <Badge
                  key={app.id}
                  variant="secondary"
                  className="flex items-center gap-2 px-3 py-2"
                >
                  <app.icon className="w-4 h-4" />
                  {app.label}
                  <button
                    onClick={() => setBlacklist(blacklist.filter((id) => id !== app.id))}
                    className="ml-1 hover:text-destructive transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
          </div>

          <p className="text-xs text-muted-foreground">
            These apps serve important needs and won't trigger interventions
          </p>
        </div>
      </section>
    </div>
  );
}