import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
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
  User, Mail, Globe, Camera, Check, Crown, 
  RotateCcw, Trash2, AlertTriangle, Loader2, Sparkles
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useSettings } from "@/hooks/useSettings";
import { useToast } from "@/hooks/use-toast";

interface SettingsAccountProps {
  onSave: () => void;
}

export function SettingsAccount({ onSave }: SettingsAccountProps) {
  const { user, updateProfile: updateAuthProfile } = useAuth();
  const { profile, deleteAccount, saving } = useProfile();
  const { resetSettings, saving: settingsSaving } = useSettings();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [name, setName] = useState(user?.name || "");
  const [avatar, setAvatar] = useState(user?.avatar || "");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const handleNameChange = async (newName: string) => {
    setName(newName);
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    
    setIsUpdating(true);
    try {
      await updateAuthProfile({ name, avatar });
      onSave();
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 500 * 1024) {
      toast({
        title: "File too large",
        description: "Avatar must be less than 500KB",
        variant: "destructive",
      });
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setAvatar(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleResetSettings = async () => {
    setIsResetting(true);
    await resetSettings();
    setIsResetting(false);
    onSave();
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    const success = await deleteAccount();
    setIsDeleting(false);
    if (success) {
      setDeleteConfirm("");
    }
  };

  const initials = (user?.name || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const hasChanges = name !== user?.name || avatar !== user?.avatar;

  // Subscription tier display info
  const tierInfo = {
    free: {
      label: "Free Plan",
      badgeClass: "bg-muted text-muted-foreground",
      price: "Free",
      icon: Sparkles,
    },
    pro: {
      label: "Pro Plan",
      badgeClass: "bg-primary/20 text-primary",
      price: "$9.99/month",
      icon: Crown,
    },
    team: {
      label: "Team Plan",
      badgeClass: "bg-success/20 text-success",
      price: "$29.99/month",
      icon: Crown,
    },
  };

  const currentTier = user?.subscription?.tier || "free";
  const currentTierInfo = tierInfo[currentTier];
  const TierIcon = currentTierInfo.icon;
  
  const interventionsUsed = user?.subscription?.interventionsUsed || 0;
  const interventionsLimit = user?.subscription?.interventionsLimit || 50;
  const usagePercent = interventionsLimit === Infinity 
    ? 0 
    : Math.min((interventionsUsed / interventionsLimit) * 100, 100);

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Account</h2>
        <p className="text-muted-foreground">
          Manage your profile and subscription
        </p>
      </div>

      {/* Profile */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Profile</h3>
          <p className="text-sm text-muted-foreground">
            Your personal information
          </p>
        </div>

        <div className="p-6 rounded-xl bg-card/50 border border-border space-y-6">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar className="w-20 h-20">
                <AvatarImage src={avatar || user?.avatar} />
                <AvatarFallback className="text-xl bg-primary/20 text-primary">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <Camera className="w-3 h-3" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                Click to upload a new avatar
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                JPG, PNG or GIF. Max 500KB.
              </p>
            </div>
          </div>

          {/* Form fields */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label className="text-sm text-foreground flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                Display name
              </Label>
              <Input
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="mt-1"
                minLength={3}
                maxLength={30}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {name.length}/30 characters
              </p>
            </div>

            <div>
              <Label className="text-sm text-foreground flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground" />
                Email
                <Badge className="bg-success/20 text-success text-xs">
                  <Check className="w-2 h-2 mr-1" />
                  Verified
                </Badge>
              </Label>
              <Input
                type="email"
                value={user?.email || ""}
                disabled
                className="mt-1 bg-muted"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Email cannot be changed
              </p>
            </div>

            <div className="md:col-span-2">
              <Label className="text-sm text-foreground flex items-center gap-2">
                <Globe className="w-4 h-4 text-muted-foreground" />
                Timezone
              </Label>
              <Input
                value={Intl.DateTimeFormat().resolvedOptions().timeZone}
                disabled
                className="mt-1 bg-muted"
                placeholder="Auto-detected"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Auto-detected from your browser
              </p>
            </div>
          </div>

          {hasChanges && (
            <div className="pt-4 border-t border-border">
              <Button 
                onClick={handleSaveProfile}
                disabled={isUpdating || name.length < 3}
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Subscription */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Subscription</h3>
          <p className="text-sm text-muted-foreground">
            Your current plan and usage
          </p>
        </div>

        <div className="p-6 rounded-xl bg-card/50 border border-border space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20">
                <TierIcon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">{currentTierInfo.label}</span>
                  <Badge className={currentTierInfo.badgeClass}>Current</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{currentTierInfo.price}</p>
              </div>
            </div>
            {currentTier === "free" ? (
              <Button className="gap-2" disabled>
                <Crown className="w-4 h-4" />
                Upgrade to Pro (Coming Soon)
              </Button>
            ) : (
              <Button variant="outline" disabled>Manage subscription</Button>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Interventions this month</span>
              <span className="text-foreground font-medium">
                {interventionsUsed} / {interventionsLimit === Infinity ? "∞" : interventionsLimit}
              </span>
            </div>
            {interventionsLimit !== Infinity && (
              <Progress value={usagePercent} className="h-2" />
            )}
            <p className="text-xs text-muted-foreground">
              Resets on the 1st of each month
            </p>
          </div>

          {currentTier === "free" && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-info/10 border border-info/20">
              <Crown className="w-4 h-4 text-info shrink-0" />
              <p className="text-sm text-info">
                Pro plan with unlimited interventions coming soon!
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Danger Zone */}
      <section className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-destructive mb-1">Danger Zone</h3>
          <p className="text-sm text-muted-foreground">
            Irreversible actions that affect your account
          </p>
        </div>

        <div className="p-6 rounded-xl border-2 border-destructive/30 bg-destructive/5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <span className="font-medium text-foreground">Reset all settings</span>
              <p className="text-sm text-muted-foreground mt-0.5">
                Restore all settings to their default values
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="gap-2" disabled={isResetting || settingsSaving}>
                  {isResetting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RotateCcw className="w-4 h-4" />
                  )}
                  Reset
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset all settings?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will restore all your settings to their default values. Your data and history will not be affected.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleResetSettings}>
                    Reset settings
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          <div className="border-t border-destructive/20 pt-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <span className="font-medium text-foreground">Delete my account</span>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Permanently delete your account and all associated data
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="gap-2">
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-destructive">
                      <AlertTriangle className="w-5 h-5" />
                      Delete your account?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="space-y-4">
                      <p>This action cannot be undone. This will permanently delete:</p>
                      <ul className="list-disc list-inside text-sm space-y-1">
                        <li>Your profile and settings</li>
                        <li>All usage history and patterns</li>
                        <li>Focus session records</li>
                        <li>Streak data and achievements</li>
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
                      disabled={deleteConfirm !== "DELETE" || isDeleting}
                      onClick={handleDeleteAccount}
                      className="bg-destructive hover:bg-destructive/90"
                    >
                      {isDeleting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        "Delete my account"
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}