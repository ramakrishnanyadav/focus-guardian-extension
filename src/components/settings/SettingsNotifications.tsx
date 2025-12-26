import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Bell, Mail, Clock, Shield } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";
import { useToast } from "@/hooks/use-toast";

interface SettingsNotificationsProps {
  onSave: () => void;
}

// These notification types are not yet connected to real functionality
// Keeping only the ones that work
const notificationTypes = [
  { id: "streaks", label: "Streak milestones", description: "Celebrate your focus streaks", working: true },
  { id: "interventions", label: "Intervention reminders", description: "Get notified when interventions trigger", working: false },
  { id: "intention", label: "Daily intention prompt", description: "Morning reminder to set your focus intention", working: false },
  { id: "weekly", label: "Weekly summary ready", description: "Your weekly focus report is ready", working: false },
  { id: "insights", label: "Pattern insights", description: "When we discover new focus patterns", working: false },
];

export function SettingsNotifications({ onSave }: SettingsNotificationsProps) {
  const { settings, updateSettings, saving } = useSettings();
  const { toast } = useToast();

  const handleChange = async (updates: Parameters<typeof updateSettings>[0]) => {
    const success = await updateSettings(updates);
    if (success) onSave();
  };

  const requestBrowserPermission = async () => {
    if (!("Notification" in window)) {
      toast({
        title: "Not supported",
        description: "Your browser doesn't support notifications",
        variant: "destructive",
      });
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      await handleChange({ browser_push: true });
      toast({
        title: "Notifications enabled",
        description: "You'll now receive browser notifications",
      });
    } else {
      toast({
        title: "Permission denied",
        description: "Enable notifications in your browser settings",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Notifications</h2>
        <p className="text-muted-foreground">
          Control when and how you receive updates
        </p>
      </div>

      {/* Master Toggle */}
      <section className="space-y-6">
        <div className="p-4 rounded-xl bg-card/50 border border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-primary" />
              <div>
                <span className="font-medium text-foreground">Enable notifications</span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Master toggle for all notifications
                </p>
              </div>
            </div>
            <Switch
              checked={settings.notifications_enabled}
              onCheckedChange={(v) => handleChange({ notifications_enabled: v })}
              disabled={saving}
            />
          </div>
        </div>
      </section>

      {settings.notifications_enabled && (
        <>
          {/* Notification Types */}
          <section className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-1">What to notify</h3>
              <p className="text-sm text-muted-foreground">
                Choose which updates you want to receive
              </p>
            </div>

            <div className="space-y-3">
              {notificationTypes.map((type) => (
                <Label
                  key={type.id}
                  className={`flex items-center justify-between p-4 rounded-xl bg-card/50 border border-border ${
                    type.working ? 'cursor-pointer hover:bg-card/80' : 'opacity-60'
                  } transition-colors`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{type.label}</span>
                      {!type.working && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                          Coming Soon
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{type.description}</p>
                  </div>
                  <Switch disabled={!type.working || saving} />
                </Label>
              ))}
            </div>
          </section>

          {/* Delivery Method */}
          <section className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-1">How to notify</h3>
              <p className="text-sm text-muted-foreground">
                Choose how you want to receive notifications
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-card/50 border border-border space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Bell className="w-5 h-5 text-info" />
                    <div>
                      <span className="font-medium text-foreground">Browser notifications</span>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Get notified even when the tab is in background
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={settings.browser_push}
                    onCheckedChange={(v) => {
                      if (v && Notification.permission !== "granted") {
                        requestBrowserPermission();
                      } else {
                        handleChange({ browser_push: v });
                      }
                    }}
                    disabled={saving}
                  />
                </div>
                {settings.browser_push && Notification.permission !== "granted" && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={requestBrowserPermission}
                    className="ml-8"
                  >
                    Enable browser permission
                  </Button>
                )}
              </div>

              <div className="p-4 rounded-xl bg-card/50 border border-border space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-accent" />
                    <div>
                      <span className="font-medium text-foreground">Email digest</span>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Receive a summary of your focus activity
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={settings.email_digest}
                    onCheckedChange={(v) => handleChange({ email_digest: v })}
                    disabled={saving}
                  />
                </div>

                {settings.email_digest && (
                  <div className="ml-8">
                    <Label className="text-sm text-muted-foreground mb-2 block">Frequency</Label>
                    <Select
                      value={settings.email_frequency}
                      onValueChange={(v) => handleChange({ email_frequency: v })}
                      disabled={saving}
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Quiet Hours */}
          <section className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-1">Quiet Hours</h3>
              <p className="text-sm text-muted-foreground">
                Set times when notifications should be silenced
              </p>
            </div>

            <div className="p-4 rounded-xl bg-card/50 border border-border space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-energy" />
                  <span className="font-medium text-foreground">Enable quiet hours</span>
                </div>
                <Switch
                  checked={settings.quiet_hours_enabled}
                  onCheckedChange={(v) => handleChange({ quiet_hours_enabled: v })}
                  disabled={saving}
                />
              </div>

              {settings.quiet_hours_enabled && (
                <div className="ml-8 space-y-4">
                  <div className="flex items-center gap-4">
                    <div>
                      <Label className="text-sm text-muted-foreground">From</Label>
                      <Input
                        type="time"
                        value={settings.quiet_hours_start}
                        onChange={(e) => handleChange({ quiet_hours_start: e.target.value })}
                        className="mt-1 w-28"
                        disabled={saving}
                      />
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">To</Label>
                      <Input
                        type="time"
                        value={settings.quiet_hours_end}
                        onChange={(e) => handleChange({ quiet_hours_end: e.target.value })}
                        className="mt-1 w-28"
                        disabled={saving}
                      />
                    </div>
                  </div>

                  <Label className="flex items-center gap-3 cursor-pointer">
                    <Checkbox defaultChecked disabled={saving} />
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-foreground">Allow important reminders (e.g., end of focus block)</span>
                    </div>
                  </Label>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}