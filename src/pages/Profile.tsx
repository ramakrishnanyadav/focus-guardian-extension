import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { Sidebar } from '@/components/Sidebar';
import { MobileNav } from '@/components/MobileNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  User, Mail, Camera, Check, Calendar, Loader2, 
  ArrowLeft, Crown
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Profile() {
  const { user, userProfile, updateProfile } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [displayName, setDisplayName] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Initialize state when userProfile loads
  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhotoURL(userProfile.photoURL || '');
    }
  }, [userProfile]);

  if (!user || !userProfile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const initials = userProfile.displayName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (max 500KB)
    if (file.size > 500 * 1024) {
      toast({
        title: 'File too large',
        description: 'Avatar must be less than 500KB',
        variant: 'destructive',
      });
      return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload an image file',
        variant: 'destructive',
      });
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setPhotoURL(base64);
      setHasChanges(true);
    };
    reader.readAsDataURL(file);
  };

  const handleNameChange = (value: string) => {
    setDisplayName(value);
    setHasChanges(
      value !== userProfile.displayName || 
      photoURL !== (userProfile.photoURL || '')
    );
  };

  const handleSave = async () => {
    if (!hasChanges) return;

    setIsLoading(true);

    try {
      await updateProfile({ 
        displayName, 
        photoURL: photoURL || null 
      });
      
      setHasChanges(false);
      toast({
        title: 'Profile updated',
        description: 'Your changes have been saved.',
      });
    } catch (error) {
      toast({
        title: 'Update failed',
        description: error instanceof Error ? error.message : 'Please try again',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const subscription = userProfile.subscription || { tier: 'free', status: 'active' };

  const subscriptionBadge = {
    free: { label: 'Free', className: 'bg-muted text-muted-foreground' },
    pro: { label: 'Pro', className: 'bg-primary/20 text-primary' },
    team: { label: 'Team', className: 'bg-success/20 text-success' },
  }[subscription.tier];

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <MobileNav />
      
      <main className="lg:ml-64 p-4 lg:p-8 pt-20 lg:pt-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="max-w-2xl mx-auto"
        >
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <Link 
              to="/settings" 
              className="p-2 rounded-lg hover:bg-muted transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-muted-foreground" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Profile</h1>
              <p className="text-muted-foreground">Manage your personal information</p>
            </div>
          </div>

          {/* Profile Card */}
          <div className="space-y-6 p-6 rounded-xl bg-card border border-border">
            {/* Avatar Section */}
            <div className="flex items-center gap-6">
              <div className="relative">
                <Avatar className="w-24 h-24">
                  <AvatarImage src={photoURL || user.photoURL || ''} />
                  <AvatarFallback className="text-2xl bg-primary/20 text-primary">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 p-2 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-lg"
                >
                  <Camera className="w-4 h-4" />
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

            {/* Form Fields */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-foreground flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  Display name
                </Label>
                <Input
                  id="name"
                  value={displayName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Your name"
                  maxLength={30}
                  minLength={3}
                />
                <p className="text-xs text-muted-foreground">
                  {displayName.length}/30 characters (min 3)
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-foreground flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  Email
                  <Badge className="bg-success/20 text-success text-xs">
                    <Check className="w-2 h-2 mr-1" />
                    Verified
                  </Badge>
                </Label>
                <Input
                  value={userProfile.email}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Email cannot be changed
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-foreground flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  Member since
                </Label>
                <Input
                  value={userProfile.createdAt.toDate().toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                  disabled
                  className="bg-muted"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-foreground flex items-center gap-2">
                  <Crown className="w-4 h-4 text-muted-foreground" />
                  Subscription
                </Label>
                <div className="flex items-center gap-2">
                  <Badge className={subscriptionBadge.className}>
                    {subscriptionBadge.label}
                  </Badge>
                  {subscription.tier === 'free' && (
                    <Link to="/settings">
                      <Button variant="link" size="sm" className="text-primary">
                        Upgrade to Pro →
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="pt-4 border-t border-border">
              <Button
                onClick={handleSave}
                disabled={!hasChanges || isLoading || displayName.length < 3}
                className="w-full sm:w-auto"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save changes'
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}