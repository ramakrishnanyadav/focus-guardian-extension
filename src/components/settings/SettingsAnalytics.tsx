import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { 
  BarChart3, Globe, Search, Download, FileText, Trash2,
  Mail, Users, Eye, EyeOff, Shield, Loader2
} from "lucide-react";
import { useSettings } from "@/hooks/useSettings";

interface SettingsAnalyticsProps {
  onSave: () => void;
}

export function SettingsAnalytics({ onSave }: SettingsAnalyticsProps) {
  const { settings, updateSettings, exportData, deleteAllData, sendNotification, saving } = useSettings();
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [exporting, setExporting] = useState(false);

  const handleChange = async (updates: Parameters<typeof updateSettings>[0]) => {
    const success = await updateSettings(updates);
    if (success) onSave();
  };

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Analytics & Privacy</h2>
        <p className="text-muted-foreground">
          Control how your data is collected, analyzed, and shared
        </p>
      </div>

      {/* Data Collection */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Data Collection</h3>
          <p className="text-sm text-muted-foreground">
            Choose what data is collected for insights
          </p>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-card/50 border border-border">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <BarChart3 className="w-5 h-5 text-info mt-0.5" />
                <div>
                  <span className="font-medium text-foreground">Detailed usage tracking</span>
                  <p className="text-xs text-muted-foreground mt-1">
                    {settings.detailed_tracking
                      ? "Track app opens, duration, timestamps"
                      : "Only track intervention responses"}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Shield className="w-3 h-3 text-success" />
                    <span className="text-xs text-success">All data stored locally first, synced encrypted</span>
                  </div>
                </div>
              </div>
              <Switch
                checked={settings.detailed_tracking}
                onCheckedChange={(v) => handleChange({ detailed_tracking: v })}
                disabled={saving}
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-card/50 border border-border">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <Globe className="w-5 h-5 text-accent mt-0.5" />
                <div>
                  <span className="font-medium text-foreground">Anonymous contribution</span>
                  <p className="text-xs text-muted-foreground mt-1">
                    Help improve the system by contributing anonymized patterns
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Your data will be aggregated with 10,000+ users for research
                  </p>
                  {settings.anonymous_contribution && (
                    <Badge className="mt-2 bg-energy/20 text-energy border-energy/30">
                      Research Contributor
                    </Badge>
                  )}
                </div>
              </div>
              <Switch
                checked={settings.anonymous_contribution}
                onCheckedChange={(v) => handleChange({ anonymous_contribution: v })}
                disabled={saving}
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <Search className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <span className="font-medium text-foreground">Pattern detection</span>
                  <p className="text-xs text-muted-foreground mt-1">
                    Allow AI analysis to identify behavioral patterns
                  </p>
                </div>
              </div>
              <Switch
                checked={settings.pattern_detection}
                onCheckedChange={(v) => handleChange({ pattern_detection: v })}
                disabled={saving}
              />
            </div>

            {settings.pattern_detection && (
              <div className="ml-8 space-y-2">
                <Label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.pattern_temporal}
                    onChange={(e) => handleChange({ pattern_temporal: e.target.checked })}
                    className="rounded border-border bg-input"
                  />
                  <span className="text-sm text-foreground">Temporal patterns (time-of-day)</span>
                </Label>
                <Label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.pattern_trigger}
                    onChange={(e) => handleChange({ pattern_trigger: e.target.checked })}
                    className="rounded border-border bg-input"
                  />
                  <span className="text-sm text-foreground">Trigger analysis (what precedes distractions)</span>
                </Label>
                <Label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.pattern_effectiveness}
                    onChange={(e) => handleChange({ pattern_effectiveness: e.target.checked })}
                    className="rounded border-border bg-input"
                  />
                  <span className="text-sm text-foreground">Effectiveness tracking (which interventions work)</span>
                </Label>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Data Export */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Data Export</h3>
          <p className="text-sm text-muted-foreground">
            Download or manage your data
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button 
            variant="outline" 
            className="gap-2"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              await exportData('json');
              setExporting(false);
            }}
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Download my data (JSON)
          </Button>
          <Button 
            variant="outline" 
            className="gap-2"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              await exportData('pdf');
              setExporting(false);
            }}
          >
            <FileText className="w-4 h-4" />
            Generate report (PDF)
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="gap-2 text-destructive border-destructive/30 hover:bg-destructive/10">
                <Trash2 className="w-4 h-4" />
                Delete all data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription className="space-y-4">
                  <p>This action cannot be undone. This will permanently delete all your data including:</p>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    <li>All usage history and patterns</li>
                    <li>Intervention statistics</li>
                    <li>Focus session records</li>
                    <li>Personal settings and preferences</li>
                  </ul>
                  <div className="pt-2">
                    <Label className="text-sm text-foreground">Type DELETE to confirm:</Label>
                    <Input
                      value={deleteConfirm}
                      onChange={(e) => setDeleteConfirm(e.target.value)}
                      placeholder="DELETE"
                      className="mt-2"
                    />
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setDeleteConfirm("")}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  disabled={deleteConfirm !== "DELETE"}
                  className="bg-destructive hover:bg-destructive/90"
                  onClick={async () => {
                    await deleteAllData();
                    setDeleteConfirm("");
                  }}
                >
                  Delete Everything
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </section>

      {/* Sharing */}
      <section className="space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-semibold text-foreground">Sharing</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
              Coming Soon
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Privacy-controlled sharing options (not yet active)
          </p>
        </div>

        <div className="space-y-4 opacity-60 pointer-events-none">
          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-info mt-0.5" />
                <div>
                  <span className="font-medium text-foreground">Share weekly summary with accountability partner</span>
                  <p className="text-xs text-muted-foreground mt-1">
                    They'll see progress and streaks, no sensitive details
                  </p>
                </div>
              </div>
              <Switch
                checked={false}
                disabled={true}
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-accent mt-0.5" />
                <div>
                  <span className="font-medium text-foreground">Public anonymized leaderboard</span>
                  <p className="text-xs text-muted-foreground mt-1">
                    Only shows streak length and rough focus time
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <EyeOff className="w-3 h-3" /> Hides: Specific apps, exact times, personal goals
                  </p>
                </div>
              </div>
              <Switch
                checked={false}
                disabled={true}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}