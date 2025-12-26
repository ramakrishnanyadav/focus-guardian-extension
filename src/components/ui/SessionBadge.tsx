// components/SessionBadge.tsx - Shows session source and mode indicators
import { Monitor, Globe } from 'lucide-react';

interface SessionBadgeProps {
  source?: 'web' | 'extension';
  strictMode?: boolean;
  tabSwitches?: number;
  className?: string;
}

export const SessionBadge = ({ 
  source = 'web', 
  strictMode = false, 
  tabSwitches,
  className = '' 
}: SessionBadgeProps) => {
  return (
    <div className={`flex items-center gap-2 flex-wrap ${className}`}>
      {/* Source Badge */}
      {source === 'extension' ? (
        <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded flex items-center gap-1">
          <Monitor className="w-3 h-3" />
          Extension
        </span>
      ) : (
        <span className="text-xs bg-success/20 text-success px-2 py-0.5 rounded flex items-center gap-1">
          <Globe className="w-3 h-3" />
          Web
        </span>
      )}

      {/* Strict Mode Badge */}
      {strictMode && (
        <span className="text-xs bg-warning/20 text-warning px-2 py-0.5 rounded font-medium">
          Strict
        </span>
      )}

      {/* Tab Switches (only show for extension sessions with strict mode) */}
      {source === 'extension' && strictMode && tabSwitches !== undefined && (
        <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded">
          Tabs: {tabSwitches}
        </span>
      )}
    </div>
  );
};