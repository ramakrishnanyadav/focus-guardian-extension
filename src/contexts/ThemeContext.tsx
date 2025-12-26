import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

type Theme = 'dark' | 'light' | 'auto';
type AccentColor = 'purple' | 'blue' | 'green' | 'orange' | 'gold';

interface ThemeContextType {
  theme: Theme;
  accentColor: AccentColor;
  effectiveTheme: 'dark' | 'light';
  setTheme: (theme: Theme) => void;
  setAccentColor: (color: AccentColor) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'focus-guardian-theme';
const ACCENT_STORAGE_KEY = 'focus-guardian-accent';

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved && ['dark', 'light', 'auto'].includes(saved)) {
        return saved as Theme;
      }
      return 'dark';
    } catch {
      return 'dark';
    }
  });

  const [accentColor, setAccentColorState] = useState<AccentColor>(() => {
    try {
      const saved = localStorage.getItem(ACCENT_STORAGE_KEY);
      if (saved && ['purple', 'blue', 'green', 'orange', 'gold'].includes(saved)) {
        return saved as AccentColor;
      }
      return 'gold';
    } catch {
      return 'gold';
    }
  });

  const [effectiveTheme, setEffectiveTheme] = useState<'dark' | 'light'>('dark');

  // Handle auto theme based on system preference
  useEffect(() => {
    const updateEffectiveTheme = () => {
      if (theme === 'auto') {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        setEffectiveTheme(mediaQuery.matches ? 'dark' : 'light');
      } else {
        setEffectiveTheme(theme);
      }
    };

    updateEffectiveTheme();

    if (theme === 'auto') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => updateEffectiveTheme();
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [theme]);

  // Apply theme to document - this is the critical part
  useEffect(() => {
    const root = document.documentElement;
    
    // Remove all theme classes first
    root.classList.remove('light', 'dark');
    
    // Add the effective theme class
    root.classList.add(effectiveTheme);
    
    // Set data attributes for CSS selectors
    root.setAttribute('data-theme', effectiveTheme);
    root.setAttribute('data-accent', accentColor);

    // Update meta theme-color for mobile browsers
    let metaTheme = document.querySelector('meta[name="theme-color"]');
    if (!metaTheme) {
      metaTheme = document.createElement('meta');
      metaTheme.setAttribute('name', 'theme-color');
      document.head.appendChild(metaTheme);
    }
    
    const colors = {
      dark: '#0a0612',
      light: '#fafafa'
    };
    metaTheme.setAttribute('content', colors[effectiveTheme]);

    // Add theme-transition class for smooth transitions
    root.classList.add('theme-transition');
    const timeout = setTimeout(() => {
      root.classList.remove('theme-transition');
    }, 300);

    return () => clearTimeout(timeout);
  }, [effectiveTheme, accentColor]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  };

  const setAccentColor = (newColor: AccentColor) => {
    setAccentColorState(newColor);
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, newColor);
    } catch (error) {
      console.error('Failed to save accent color:', error);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        accentColor,
        effectiveTheme,
        setTheme,
        setAccentColor
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};
