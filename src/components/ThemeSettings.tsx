import { useTheme } from '@/contexts/ThemeContext';
import { Sun, Moon, Monitor, Check } from 'lucide-react';
import { motion } from 'framer-motion';

export const ThemeSettings = () => {
  const { theme, accentColor, setTheme, setAccentColor, effectiveTheme } = useTheme();

  const themes = [
    { value: 'light' as const, label: 'Light', icon: Sun },
    { value: 'dark' as const, label: 'Dark', icon: Moon },
    { value: 'auto' as const, label: 'Auto', icon: Monitor },
  ];

  const accentColors = [
    { value: 'gold' as const, label: 'Gold', bgClass: 'bg-amber-500', ringClass: 'ring-amber-500' },
    { value: 'purple' as const, label: 'Purple', bgClass: 'bg-violet-500', ringClass: 'ring-violet-500' },
    { value: 'blue' as const, label: 'Blue', bgClass: 'bg-blue-500', ringClass: 'ring-blue-500' },
    { value: 'green' as const, label: 'Green', bgClass: 'bg-emerald-500', ringClass: 'ring-emerald-500' },
    { value: 'orange' as const, label: 'Orange', bgClass: 'bg-orange-500', ringClass: 'ring-orange-500' },
  ];

  return (
    <div className="space-y-8">
      {/* Theme Mode */}
      <div>
        <h3 className="text-lg font-semibold mb-4 text-foreground">Theme Mode</h3>
        <div className="grid grid-cols-3 gap-3">
          {themes.map(({ value, label, icon: Icon }) => (
            <motion.button
              key={value}
              onClick={() => setTheme(value)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`
                relative flex flex-col items-center gap-3 p-5 rounded-xl border-2
                transition-all duration-200
                ${theme === value
                  ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20'
                  : 'border-border bg-card/50 hover:border-primary/50 hover:bg-card'}
              `}
            >
              {theme === value && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-2 right-2"
                >
                  <Check className="w-4 h-4 text-primary" />
                </motion.div>
              )}
              <div className={`p-3 rounded-lg ${theme === value ? 'bg-primary/20' : 'bg-muted/50'}`}>
                <Icon className={`w-6 h-6 ${theme === value ? 'text-primary' : 'text-muted-foreground'}`} />
              </div>
              <span className="text-sm font-medium">{label}</span>
            </motion.button>
          ))}
        </div>
        {theme === 'auto' && (
          <p className="mt-3 text-sm text-muted-foreground">
            Currently using {effectiveTheme} theme based on your system preference.
          </p>
        )}
      </div>

      {/* Accent Color */}
      <div>
        <h3 className="text-lg font-semibold mb-4 text-foreground">Accent Color</h3>
        <div className="flex gap-4">
          {accentColors.map(({ value, label, bgClass, ringClass }) => (
            <motion.button
              key={value}
              onClick={() => setAccentColor(value)}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className={`
                relative w-12 h-12 rounded-full ${bgClass}
                transition-all duration-200
                ${accentColor === value 
                  ? `ring-4 ring-offset-4 ring-offset-background ${ringClass}` 
                  : 'hover:ring-2 hover:ring-offset-2 hover:ring-offset-background hover:ring-white/30'}
              `}
              title={label}
            >
              {accentColor === value && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <Check className="w-6 h-6 text-white drop-shadow-lg" />
                </motion.div>
              )}
            </motion.button>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Selected: <span className="font-medium text-foreground capitalize">{accentColor}</span>
        </p>
      </div>

      {/* Preview */}
      <div>
        <h3 className="text-lg font-semibold mb-4 text-foreground">Preview</h3>
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold">FG</span>
            </div>
            <div>
              <p className="font-semibold text-foreground">Focus Guardian</p>
              <p className="text-sm text-muted-foreground">Your theme preview</p>
            </div>
          </div>
          
          <div className="flex gap-3">
            <button className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity">
              Primary Button
            </button>
            <button className="px-4 py-2 rounded-lg bg-secondary text-secondary-foreground font-medium text-sm hover:bg-secondary/80 transition-colors">
              Secondary
            </button>
            <button className="px-4 py-2 rounded-lg border border-border text-foreground font-medium text-sm hover:bg-muted/50 transition-colors">
              Outline
            </button>
          </div>

          <div className="flex gap-2">
            <span className="px-3 py-1 rounded-full bg-success/20 text-success text-xs font-medium">Success</span>
            <span className="px-3 py-1 rounded-full bg-destructive/20 text-destructive text-xs font-medium">Error</span>
            <span className="px-3 py-1 rounded-full bg-info/20 text-info text-xs font-medium">Info</span>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-border">
        <p className="text-sm text-muted-foreground">
          Theme preferences are saved automatically and persist across sessions.
        </p>
      </div>
    </div>
  );
};

export default ThemeSettings;
