import React, { Component, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    this.setState({ errorInfo });
    
    // Log error
    console.error('Error caught by boundary:', error, errorInfo);
    
    // Call optional error handler
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleGoHome = (): void => {
    window.location.href = '/';
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <motion.div
          className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <motion.div
            className="w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center mb-6"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.1 }}
          >
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </motion.div>
          
          <h2 className="text-2xl font-bold text-foreground mb-2">
            Something went wrong
          </h2>
          <p className="text-muted-foreground mb-6 max-w-md">
            We encountered an unexpected error. Your data is safe, and you can try again.
          </p>
          
          <div className="flex gap-4">
            <Button onClick={this.handleRetry} variant="default">
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
            <Button onClick={this.handleGoHome} variant="outline">
              <Home className="w-4 h-4 mr-2" />
              Go Home
            </Button>
          </div>
          
          {process.env.NODE_ENV === 'development' && this.state.error && (
            <motion.details
              className="mt-8 p-4 bg-muted/50 rounded-lg text-left max-w-2xl w-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <summary className="cursor-pointer text-sm font-medium text-muted-foreground mb-2">
                Technical Details
              </summary>
              <pre className="text-xs text-destructive overflow-auto p-2 bg-background rounded">
                {this.state.error.message}
                {'\n\n'}
                {this.state.error.stack}
              </pre>
            </motion.details>
          )}
        </motion.div>
      );
    }

    return this.props.children;
  }
}

// Specialized error fallbacks
export const ChartErrorFallback = ({ onRetry }: { onRetry?: () => void }) => (
  <div className="flex flex-col items-center justify-center h-64 bg-muted/30 rounded-lg border border-border/50">
    <AlertTriangle className="w-8 h-8 text-amber-500 mb-3" />
    <p className="text-muted-foreground text-sm mb-4">Chart data couldn't load</p>
    {onRetry && (
      <Button onClick={onRetry} variant="ghost" size="sm">
        <RefreshCw className="w-3 h-3 mr-2" />
        Retry
      </Button>
    )}
  </div>
);

export const AnalyticsErrorFallback = ({ onRetry }: { onRetry?: () => void }) => (
  <div className="flex flex-col items-center justify-center p-8 bg-muted/30 rounded-lg border border-border/50">
    <AlertTriangle className="w-10 h-10 text-amber-500 mb-4" />
    <h3 className="text-lg font-semibold text-foreground mb-2">
      Analytics Temporarily Unavailable
    </h3>
    <p className="text-muted-foreground text-sm text-center mb-4">
      Your data is safe. Try refreshing the page.
    </p>
    {onRetry && (
      <Button onClick={onRetry} variant="outline" size="sm">
        <RefreshCw className="w-4 h-4 mr-2" />
        Refresh
      </Button>
    )}
  </div>
);
