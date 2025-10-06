import React from "react";
import { cn } from "./utils";

/**
 * Theme configuration interface for multi-tenant support
 */
export interface ThemeConfig {
  /** Unique identifier for the theme */
  id: string;

  /** Display name for the theme */
  name: string;

  /** Theme description */
  description?: string;

  /** CSS custom properties for the theme */
  cssVariables: Record<string, string>;

  /** Theme metadata */
  metadata?: {
    version?: string;
    author?: string;
    tags?: string[];
  };
}

/**
 * Default themes included in the design system
 */
export const defaultThemes: Record<string, ThemeConfig> = {
  light: {
    id: "light",
    name: "Light",
    description: "Default light theme with WCAG AA compliance",
    cssVariables: {
      "--background": "0 0% 100%",
      "--foreground": "222.2 84% 4.9%",
      "--card": "0 0% 100%",
      "--card-foreground": "222.2 84% 4.9%",
      "--popover": "0 0% 100%",
      "--popover-foreground": "222.2 84% 4.9%",
      "--primary": "221.2 83.2% 53.3%",
      "--primary-foreground": "210 40% 98%",
      "--secondary": "210 40% 96%",
      "--secondary-foreground": "222.2 84% 4.9%",
      "--muted": "210 40% 96%",
      "--muted-foreground": "215.4 16.3% 46.9%",
      "--accent": "210 40% 96%",
      "--accent-foreground": "222.2 84% 4.9%",
      "--destructive": "0 84.2% 60.2%",
      "--destructive-foreground": "210 40% 98%",
      "--border": "214.3 31.8% 91.4%",
      "--input": "214.3 31.8% 91.4%",
      "--ring": "221.2 83.2% 53.3%",
      "--success": "142.1 76.2% 36.3%",
      "--success-foreground": "355.7 100% 97.3%",
      "--warning": "32.5 94.6% 43.7%",
      "--warning-foreground": "23 83.3% 8%",
      "--info": "199.5 89.2% 48.4%",
      "--info-foreground": "210 40% 98%",
    },
  },

  dark: {
    id: "dark",
    name: "Dark",
    description: "Dark theme optimized for low-light environments",
    cssVariables: {
      "--background": "222.2 84% 4.9%",
      "--foreground": "210 40% 98%",
      "--card": "222.2 84% 4.9%",
      "--card-foreground": "210 40% 98%",
      "--popover": "222.2 84% 4.9%",
      "--popover-foreground": "210 40% 98%",
      "--primary": "217.2 91.2% 59.8%",
      "--primary-foreground": "222.2 84% 4.9%",
      "--secondary": "217.2 32.6% 17.5%",
      "--secondary-foreground": "210 40% 98%",
      "--muted": "217.2 32.6% 17.5%",
      "--muted-foreground": "215 20.2% 65.1%",
      "--accent": "217.2 32.6% 17.5%",
      "--accent-foreground": "210 40% 98%",
      "--destructive": "0 62.8% 30.6%",
      "--destructive-foreground": "210 40% 98%",
      "--border": "217.2 32.6% 17.5%",
      "--input": "217.2 32.6% 17.5%",
      "--ring": "224.3 76.3% 94.1%",
      "--success": "142.1 70.6% 45.3%",
      "--success-foreground": "144.9 80.4% 10%",
      "--warning": "32.5 94.6% 43.7%",
      "--warning-foreground": "23 83.3% 8%",
      "--info": "199.5 89.2% 48.4%",
      "--info-foreground": "210 40% 98%",
    },
  },

  highContrast: {
    id: "high-contrast",
    name: "High Contrast",
    description: "High contrast theme for enhanced accessibility",
    cssVariables: {
      "--background": "0 0% 0%",
      "--foreground": "0 0% 100%",
      "--card": "0 0% 0%",
      "--card-foreground": "0 0% 100%",
      "--popover": "0 0% 0%",
      "--popover-foreground": "0 0% 100%",
      "--primary": "0 0% 100%",
      "--primary-foreground": "0 0% 0%",
      "--secondary": "0 0% 20%",
      "--secondary-foreground": "0 0% 100%",
      "--muted": "0 0% 20%",
      "--muted-foreground": "0 0% 80%",
      "--accent": "0 0% 20%",
      "--accent-foreground": "0 0% 100%",
      "--destructive": "0 0% 100%",
      "--destructive-foreground": "0 0% 0%",
      "--border": "0 0% 40%",
      "--input": "0 0% 40%",
      "--ring": "0 0% 100%",
      "--success": "0 0% 100%",
      "--success-foreground": "0 0% 0%",
      "--warning": "0 0% 100%",
      "--warning-foreground": "0 0% 0%",
      "--info": "0 0% 100%",
      "--info-foreground": "0 0% 0%",
    },
  },
};

/**
 * Theme context for managing multi-tenant themes
 */
interface ThemeContextValue {
  /** Currently active theme */
  currentTheme: ThemeConfig;

  /** All available themes */
  themes: Record<string, ThemeConfig>;

  /** Apply a theme by ID */
  applyTheme: (themeId: string) => void;

  /** Register a new theme */
  registerTheme: (theme: ThemeConfig) => void;

  /** Unregister a theme */
  unregisterTheme: (themeId: string) => void;
}

const ThemeContext = React.createContext<ThemeContextValue | undefined>(undefined);

/**
 * Theme provider component for multi-tenant theming
 */
interface ThemeProviderProps {
  /** Child components */
  children: React.ReactNode;

  /** Default theme ID to use */
  defaultTheme?: string;

  /** Custom themes to include */
  customThemes?: Record<string, ThemeConfig>;

  /** Whether to persist theme selection in localStorage */
  persistTheme?: boolean;

  /** Storage key for theme persistence */
  storageKey?: string;
}

export function ThemeProvider({
  children,
  defaultTheme = "light",
  customThemes = {},
  persistTheme = true,
  storageKey = "ui-theme",
}: ThemeProviderProps) {
  // Combine default and custom themes
  const [themes, setThemes] = React.useState<Record<string, ThemeConfig>>(() => ({
    ...defaultThemes,
    ...customThemes,
  }));

  // Current theme state
  const [currentThemeId, setCurrentThemeId] = React.useState<string>(() => {
    if (persistTheme && typeof window !== "undefined") {
      return localStorage.getItem(storageKey) || defaultTheme;
    }
    return defaultTheme;
  });

  const currentTheme = themes[currentThemeId] || themes.light;

  // Apply theme CSS variables to document root
  React.useEffect(() => {
    if (typeof document !== "undefined") {
      const root = document.documentElement;

      // Apply CSS variables
      Object.entries(currentTheme.cssVariables).forEach(([property, value]) => {
        root.style.setProperty(property, value);
      });

      // Apply theme class to body for theme-specific styling
      document.body.className = document.body.className
        .replace(/theme-\w+/g, "")
        .trim();
      document.body.classList.add(`theme-${currentTheme.id}`);
    }
  }, [currentTheme]);

  // Persist theme selection
  React.useEffect(() => {
    if (persistTheme && typeof window !== "undefined") {
      localStorage.setItem(storageKey, currentThemeId);
    }
  }, [currentThemeId, persistTheme, storageKey]);

  const applyTheme = React.useCallback((themeId: string) => {
    if (themes[themeId]) {
      setCurrentThemeId(themeId);
    }
  }, [themes]);

  const registerTheme = React.useCallback((theme: ThemeConfig) => {
    setThemes(prev => ({ ...prev, [theme.id]: theme }));
  }, []);

  const unregisterTheme = React.useCallback((themeId: string) => {
    setThemes(prev => {
      const { [themeId]: removed, ...rest } = prev;
      return rest;
    });
  }, []);

  const contextValue: ThemeContextValue = {
    currentTheme,
    themes,
    applyTheme,
    registerTheme,
    unregisterTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * Hook to access theme context
 */
export function useTheme() {
  const context = React.useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

/**
 * Hook to access current theme CSS variables
 */
export function useThemeCSS() {
  const { currentTheme } = useTheme();
  return currentTheme.cssVariables;
}

/**
 * Utility function to create a tenant-specific theme
 */
export function createTenantTheme(
  baseTheme: ThemeConfig,
  overrides: Partial<ThemeConfig>
): ThemeConfig {
  return {
    ...baseTheme,
    ...overrides,
    id: overrides.id || baseTheme.id,
    name: overrides.name || baseTheme.name,
    cssVariables: {
      ...baseTheme.cssVariables,
      ...overrides.cssVariables,
    },
  };
}

/**
 * Predefined tenant theme templates
 */
export const tenantThemeTemplates = {
  corporate: (primaryColor: string) => createTenantTheme(defaultThemes.light, {
    id: "corporate",
    name: "Corporate",
    cssVariables: {
      "--primary": primaryColor,
    },
  }),

  healthcare: (primaryColor: string) => createTenantTheme(defaultThemes.light, {
    id: "healthcare",
    name: "Healthcare",
    cssVariables: {
      "--primary": primaryColor,
      "--success": "142.1 76.2% 36.3%",
      "--warning": "32.5 94.6% 43.7%",
      "--info": "199.5 89.2% 48.4%",
    },
  }),

  education: (primaryColor: string) => createTenantTheme(defaultThemes.light, {
    id: "education",
    name: "Education",
    cssVariables: {
      "--primary": primaryColor,
      "--secondary": "210 40% 96%",
      "--accent": "142.1 76.2% 36.3%",
    },
  }),
};