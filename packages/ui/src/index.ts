// Core utilities
export { cn, cva, useId, useFocusState, colorUtils, breakpoints, animations, a11y } from "./lib/utils";

// Theme system
export {
  ThemeProvider,
  useTheme,
  useThemeCSS,
  createTenantTheme,
  tenantThemeTemplates,
  defaultThemes,
  type ThemeConfig,
} from "./lib/theme";

// Component exports
export { Button, buttonVariants, type ButtonProps } from "./components/ui/button";
export { Input, inputVariants, type InputProps } from "./components/ui/input";
export { Label, labelVariants, type LabelProps } from "./components/ui/label";
export { Textarea, textareaVariants, type TextareaProps } from "./components/ui/textarea";
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, cardVariants, type CardProps } from "./components/ui/card";
export { Badge, badgeVariants, type BadgeProps } from "./components/ui/badge";

// Re-export commonly used types
export type {
  VariantProps,
} from "class-variance-authority";

// Import components for collections
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Textarea } from "./components/ui/textarea";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { ThemeProvider, useTheme, useThemeCSS, createTenantTheme, tenantThemeTemplates, defaultThemes } from "./lib/theme";
import { cn, cva, useId, useFocusState, colorUtils, breakpoints, animations, a11y } from "./lib/utils";

// Component collections for convenience
export const FormComponents = {
  Button,
  Input,
  Label,
  Textarea,
} as const;

export const LayoutComponents = {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} as const;

export const FeedbackComponents = {
  Badge,
} as const;

// Utility hooks and functions
export const Hooks = {
  useTheme,
  useThemeCSS,
  useId,
  useFocusState,
} as const;

export const Utils = {
  cn,
  cva,
  colorUtils,
  breakpoints,
  animations,
  a11y,
} as const;

// Theme utilities
export const Theme = {
  ThemeProvider,
  createTenantTheme,
  tenantThemeTemplates,
  defaultThemes,
} as const;