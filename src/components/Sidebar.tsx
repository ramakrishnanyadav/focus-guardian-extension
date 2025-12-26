// src/components/Sidebar.tsx - Firebase Version
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ThemeToggle } from './ThemeToggle';
import { 
  LayoutDashboard, 
  BarChart3, 
  Settings, 
  Flame,
  User,
  LogOut,
  Crown
} from 'lucide-react';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: BarChart3, label: 'Analytics', path: '/analytics' },
  { icon: Settings, label: 'Settings', path: '/settings' },
  { icon: User, label: 'Profile', path: '/profile' },
];

export const Sidebar = () => {
  const location = useLocation();
  const { user, signOut } = useAuth(); // Changed from logout to signOut

  // Get display name from Firebase user
  const displayName = user?.displayName || user?.email || 'User';
  const initials = displayName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'U';

  // For now, default to free plan
  // You can add subscription info to Firestore profile later
  const subscriptionTier = 'free'; // TODO: Fetch from Firestore profile
  const subscriptionLabel = {
    free: 'Free Plan',
    pro: 'Pro Member',
    team: 'Team Member',
  }[subscriptionTier];

  return (
    <motion.aside
      className="hidden lg:flex flex-col w-64 fixed left-0 top-0 bottom-0 bg-card border-r border-border p-4"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      role="navigation"
      aria-label="Main navigation"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-2 mb-8">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-orange-500 flex items-center justify-center">
          <Flame className="w-6 h-6 text-foreground" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <h1 className="font-bold text-foreground">FocusFlow</h1>
          <p className="text-xs text-muted-foreground">Behavior Analytics</p>
        </div>
        <ThemeToggle />
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {navItems.map((item, index) => {
          const isActive = location.pathname === item.path;
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
            >
              <Link
                to={item.path}
                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 focus-ring ${
                  isActive 
                    ? 'bg-primary/20 text-primary' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {/* Active indicator */}
                {isActive && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-primary to-orange-500"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <item.icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            </motion.div>
          );
        })}
      </nav>

      {/* User section */}
      <div className="mt-auto pt-4 border-t border-border space-y-3">
        <Link
          to="/profile"
          className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-muted/50 transition-colors"
        >
          <Avatar className="w-9 h-9">
            <AvatarImage src={user?.photoURL || undefined} />
            <AvatarFallback className="bg-primary/20 text-primary text-sm font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {displayName}
            </p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              {subscriptionTier !== 'free' && (
                <Crown className="w-3 h-3 text-primary" />
              )}
              <span>{subscriptionLabel}</span>
            </div>
          </div>
        </Link>

        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span className="text-sm">Sign out</span>
        </button>
      </div>
    </motion.aside>
  );
};