import React from "react";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines clsx and tailwind-merge for optimal class merging
 * Provides intelligent class name merging with Tailwind CSS
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Generates variant classes for components using class-variance-authority pattern
 * Provides type-safe variant management for component props
 */
export function cva(
  base: string,
  variants: Record<string, Record<string, string>>,
  defaultVariants?: Record<string, string>
) {
  return {
    base,
    variants,
    defaultVariants,
    merge: (props: Record<string, string | boolean | undefined>) => {
      const classes = [base];

      Object.entries(props).forEach(([key, value]) => {
        if (value && variants[key]?.[value as string]) {
          classes.push(variants[key][value as string]);
        }
      });

      return cn(classes);
    }
  };
}

/**
 * Utility for creating polymorphic component refs
 * Enables proper ref forwarding for components that can render as different elements
 */
export function createPolymorphicComponent<
  T extends React.ElementType = "div"
>() {
  return function Component({
    as,
    children,
    ...props
  }: {
    as?: T;
    children?: React.ReactNode;
  } & React.ComponentPropsWithoutRef<T>) {
    const Component = as || "div";
    return <Component {...props}>{children}</Component>;
  };
}

/**
 * Hook for managing component focus state
 * Provides accessible focus management utilities
 */
export function useFocusState() {
  const [isFocused, setIsFocused] = React.useState(false);

  return {
    isFocused,
    focusProps: {
      onFocus: () => setIsFocused(true),
      onBlur: () => setIsFocused(false),
    }
  };
}

/**
 * Utility for generating accessible IDs
 * Ensures unique IDs for form elements and ARIA relationships
 */
export function useId(prefix = "ui") {
  const id = React.useId();
  return `${prefix}-${id}`;
}

/**
 * Color contrast utilities for accessibility
 * Helps ensure WCAG compliance in dynamic scenarios
 */
export const colorUtils = {
  /**
   * Calculates relative luminance of a color
   * Used for contrast ratio calculations
   */
  getLuminance: (hexColor: string): number => {
    const hex = hexColor.replace("#", "");
    const r = parseInt(hex.substr(0, 2), 16) / 255;
    const g = parseInt(hex.substr(2, 2), 16) / 255;
    const b = parseInt(hex.substr(4, 2), 16) / 255;

    const [rs, gs, bs] = [r, g, b].map(c => {
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  },

  /**
   * Calculates contrast ratio between two colors
   * Returns value between 1 and 21 (1:1 to 21:1)
   */
  getContrastRatio: (color1: string, color2: string): number => {
    const lum1 = colorUtils.getLuminance(color1);
    const lum2 = colorUtils.getLuminance(color2);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);

    return (brightest + 0.05) / (darkest + 0.05);
  },

  /**
   * Checks if color combination meets WCAG AA standards
   */
  meetsWCAGAA: (color1: string, color2: string, isLargeText = false): boolean => {
    const ratio = colorUtils.getContrastRatio(color1, color2);
    return isLargeText ? ratio >= 3 : ratio >= 4.5;
  }
};

/**
 * Responsive breakpoint utilities
 * Provides consistent breakpoint handling across components
 */
export const breakpoints = {
  sm: "(min-width: 640px)",
  md: "(min-width: 768px)",
  lg: "(min-width: 1024px)",
  xl: "(min-width: 1280px)",
  "2xl": "(min-width: 1536px)",
} as const;

/**
 * Animation utilities for consistent motion design
 */
export const animations = {
  fadeIn: "animate-fade-in",
  slideUp: "animate-slide-up",
  scaleIn: "animate-scale-in",
} as const;

/**
 * Accessibility utilities
 */
export const a11y = {
  /**
   * Creates proper ARIA attributes for form fields
   */
  getFormFieldProps: (label: string, error?: string, description?: string) => ({
    "aria-label": label,
    "aria-invalid": !!error,
    "aria-describedby": [error && `${label}-error`, description && `${label}-description`]
      .filter(Boolean)
      .join(" ") || undefined,
  }),

  /**
   * Creates proper ARIA attributes for modal dialogs
   */
  getModalProps: (title: string, description?: string) => ({
    role: "dialog",
    "aria-modal": true,
    "aria-labelledby": `${title}-title`,
    "aria-describedby": description ? `${title}-description` : undefined,
  }),

  /**
   * Creates proper ARIA attributes for tooltips
   */
  getTooltipProps: (content: string) => ({
    role: "tooltip",
    id: `tooltip-${useId()}`,
  }),
} as const;