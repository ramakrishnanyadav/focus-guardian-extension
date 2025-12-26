// src/components/ProtectedRoute.tsx - Firebase Version
import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  requireOnboarding?: boolean;
}

/**
 * ProtectedRoute - Protects routes that require authentication
 * 
 * @param requireOnboarding - If true (default), redirects to onboarding if not completed
 * @param children - The component to render if all checks pass
 */
export function ProtectedRoute({ children, requireOnboarding = true }: ProtectedRouteProps) {
  const { user, userProfile, loading } = useAuth();
  const location = useLocation();

  // Show loading spinner while checking auth state
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Wait for user profile to load
  if (!userProfile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  // Redirect to onboarding if required and not completed
  if (requireOnboarding && !userProfile.onboardingComplete) {
    return <Navigate to="/onboarding" replace />;
  }

  // All checks passed, render the protected component
  return <>{children}</>;
}

interface PublicRouteProps {
  children: ReactNode;
}

/**
 * PublicRoute - For login/signup pages
 * Redirects authenticated users to the appropriate page
 */
export function PublicRoute({ children }: PublicRouteProps) {
  const { user, userProfile, loading } = useAuth();

  // Show loading spinner while checking auth state
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // If user is logged in
  if (user) {
    // Wait for profile to load
    if (!userProfile) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading profile...</p>
          </div>
        </div>
      );
    }

    // Redirect based on onboarding status
    if (userProfile.onboardingComplete) {
      return <Navigate to="/" replace />;
    } else {
      return <Navigate to="/onboarding" replace />;
    }
  }

  // Not logged in, show the public route (login/signup page)
  return <>{children}</>;
}

// Default export for backward compatibility
export default ProtectedRoute;