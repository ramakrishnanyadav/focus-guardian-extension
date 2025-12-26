import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Chrome, Timer, FileText, Activity, Key, ExternalLink, 
  Check, AlertCircle, Copy, RefreshCw
} from "lucide-react";

interface SettingsIntegrationsProps {
  onSave: () => void;
}

const integrations = [
  {
    id: "browser",
    name: "Browser Extension",
    icon: Chrome,
    description: "Block distractions and track focus in your browser",
    status: "installed" as const,
    insight: null,
  },
  {
    id: "pomodoro",
    name: "Pomodoro Timer",
    icon: Timer,
    description: "Sync with popular timer apps",
    status: "connected" as const,
    insight: "12 Pomodoros completed today",
  },
  {
    id: "notion",
    name: "Notion / Obsidian",
    icon: FileText,
    description: "Import tasks to align focus blocks with work",
    status: "not-connected" as const,
    insight: null,
  },
  {
    id: "fitness",
    name: "Fitness Apps",
    icon: Activity,
    description: "Correlate exercise with focus performance",
    status: "connected" as const,
    insight: "Your focus is 30% better on workout days",
  },
];

export function SettingsIntegrations({ onSave }: SettingsIntegrationsProps) {
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");

  const getStatusBadge = (status: "installed" | "connected" | "not-connected") => {
    switch (status) {
      case "installed":
        return (
          <Badge className="bg-success/20 text-success border-success/30">
            <Check className="w-3 h-3 mr-1" />
            Installed
          </Badge>
        );
      case "connected":
        return (
          <Badge className="bg-info/20 text-info border-info/30">
            <Check className="w-3 h-3 mr-1" />
            Sync enabled
          </Badge>
        );
      case "not-connected":
        return (
          <Badge variant="outline" className="text-muted-foreground">
            Not connected
          </Badge>
        );
    }
  };

  const getActionButton = (status: "installed" | "connected" | "not-connected") => {
    switch (status) {
      case "installed":
        return (
          <Button variant="outline" size="sm">
            Configure
          </Button>
        );
      case "connected":
        return (
          <Button variant="outline" size="sm" className="gap-1">
            <RefreshCw className="w-3 h-3" />
            Sync now
          </Button>
        );
      case "not-connected":
        return (
          <Button size="sm" className="gap-1">
            Connect now
          </Button>
        );
    }
  };

  const generateApiKey = () => {
    const key = `fk_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;
    setApiKey(key);
    onSave();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Integrations</h2>
        <p className="text-muted-foreground">
          Connect with other tools to enhance your focus experience
        </p>
      </div>

      {/* Connected Apps */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Connected Apps</h3>
          <p className="text-sm text-muted-foreground">
            Manage your app integrations
          </p>
        </div>

        <div className="grid gap-4">
          {integrations.map((integration) => {
            const Icon = integration.icon;
            return (
              <motion.div
                key={integration.id}
                className="p-4 rounded-xl bg-card/50 border border-border hover:bg-card/80 transition-colors"
                whileHover={{ scale: 1.01 }}
              >
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-muted/50">
                    <Icon className="w-6 h-6 text-foreground" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-foreground">{integration.name}</h4>
                      {getStatusBadge(integration.status)}
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {integration.description}
                    </p>
                    {integration.insight && (
                      <p className="text-xs text-success bg-success/10 px-2 py-1 rounded inline-block">
                        {integration.insight}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0">
                    {getActionButton(integration.status)}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Empty state hint */}
        <div className="p-4 rounded-xl border border-dashed border-border text-center">
          <p className="text-sm text-muted-foreground">
            Connect your tools to supercharge your focus experience
          </p>
        </div>
      </section>

      {/* API Access */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">API Access</h3>
          <p className="text-sm text-muted-foreground">
            For developers and power users who want custom integrations
          </p>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-4">
            <div className="flex items-center gap-2">
              <Key className="w-5 h-5 text-primary" />
              <span className="font-medium text-foreground">API Key</span>
            </div>

            {apiKey ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Input
                    type={showApiKey ? "text" : "password"}
                    value={apiKey}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => copyToClipboard(apiKey)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="flex items-center gap-2 cursor-pointer text-sm text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={showApiKey}
                      onChange={(e) => setShowApiKey(e.target.checked)}
                      className="rounded"
                    />
                    Show API key
                  </Label>
                </div>
                <div className="flex items-center gap-2 text-xs text-danger">
                  <AlertCircle className="w-3 h-3" />
                  Keep this key secret. Regenerating will invalidate the old key.
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={generateApiKey}
                  className="gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Regenerate key
                </Button>
              </div>
            ) : (
              <Button onClick={generateApiKey} className="gap-2">
                <Key className="w-4 h-4" />
                Generate API key
              </Button>
            )}
          </div>

          <div className="p-4 rounded-xl bg-card/50 border border-border space-y-4">
            <div>
              <Label className="text-sm text-foreground">Webhook URL</Label>
              <p className="text-xs text-muted-foreground mt-1">
                Receive real-time events when focus sessions start/end
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-server.com/webhook"
                className="font-mono text-sm"
              />
              <Button variant="outline" onClick={onSave}>
                Save
              </Button>
            </div>
          </div>

          <Button variant="ghost" className="gap-2 text-muted-foreground">
            <ExternalLink className="w-4 h-4" />
            View API documentation
          </Button>
        </div>
      </section>
    </div>
  );
}
