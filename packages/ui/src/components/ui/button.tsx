import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  [
    // Base styles
    "inline-flex items-center justify-center gap-2",
    "whitespace-nowrap rounded-md text-sm font-medium",
    "transition-colors duration-200",
    "focus-ring",
    "disabled:pointer-events-none disabled:opacity-50",

    // Focus styles for accessibility
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",

    // Active state
    "active:scale-95",

    // Animation
    "animate-fade-in",
  ],
  {
    variants: {
      variant: {
        default: [
          "bg-primary text-primary-foreground",
          "hover:bg-primary/90",
          "shadow-sm",
        ],
        destructive: [
          "bg-destructive text-destructive-foreground",
          "hover:bg-destructive/90",
          "shadow-sm",
        ],
        outline: [
          "border border-input bg-background",
          "hover:bg-accent hover:text-accent-foreground",
          "shadow-sm",
        ],
        secondary: [
          "bg-secondary text-secondary-foreground",
          "hover:bg-secondary/80",
          "shadow-sm",
        ],
        ghost: [
          "hover:bg-accent hover:text-accent-foreground",
        ],
        link: [
          "text-primary underline-offset-4",
          "hover:underline",
        ],
        success: [
          "bg-success text-success-foreground",
          "hover:bg-success/90",
          "shadow-sm",
        ],
        warning: [
          "bg-warning text-warning-foreground",
          "hover:bg-warning/90",
          "shadow-sm",
        ],
        info: [
          "bg-info text-info-foreground",
          "hover:bg-info/90",
          "shadow-sm",
        ],
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3 text-xs",
        lg: "h-11 rounded-md px-8 text-base",
        xl: "h-12 rounded-lg px-10 text-lg",
        icon: "h-10 w-10",
        "icon-sm": "h-8 w-8",
        "icon-lg": "h-12 w-12",
      },
      loading: {
        true: "cursor-not-allowed",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      loading: false,
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /**
   * Button content
   */
  children?: React.ReactNode;

  /**
   * Icon to display before the text
   */
  leftIcon?: React.ReactNode;

  /**
   * Icon to display after the text
   */
  rightIcon?: React.ReactNode;

  /**
   * Loading state - shows spinner and disables interaction
   */
  loading?: boolean;

  /**
   * Loading text to display instead of children when loading
   */
  loadingText?: string;

  /**
   * Accessible label for screen readers when loading
   */
  loadingLabel?: string;

  /**
   * Full width button
   */
  fullWidth?: boolean;

  /**
   * Custom spinner component
   */
  spinner?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    className,
    variant,
    size,
    loading = false,
    loadingText,
    loadingLabel,
    leftIcon,
    rightIcon,
    fullWidth = false,
    disabled,
    children,
    type = "button",
    spinner,
    ...props
  }, ref) => {
    // Generate unique IDs for accessibility
    const buttonId = React.useId();
    const loadingStatusId = `loading-${buttonId}`;

    // Default spinner component
    const defaultSpinner = (
      <svg
        className={cn(
          "animate-spin",
          size === "sm" || size === "icon-sm" ? "h-3 w-3" : "h-4 w-4"
        )}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
    );

    const isDisabled = disabled || loading;
    const showSpinner = loading && !loadingText;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={cn(
          buttonVariants({ variant, size, loading }),
          fullWidth && "w-full",
          className
        )}
        aria-busy={loading}
        aria-describedby={loading ? loadingStatusId : undefined}
        {...props}
      >
        {/* Loading indicator and status for screen readers */}
        {loading && (
          <span id={loadingStatusId} className="sr-only">
            {loadingLabel || "Loading"}
          </span>
        )}

        {/* Left icon */}
        {leftIcon && !loading && (
          <span className="shrink-0" aria-hidden="true">
            {leftIcon}
          </span>
        )}

        {/* Loading spinner */}
        {showSpinner && (
          <span className="shrink-0" aria-hidden="true">
            {spinner || defaultSpinner}
          </span>
        )}

        {/* Button content */}
        <span className={cn(loading && "opacity-70")}>
          {loading && loadingText ? loadingText : children}
        </span>

        {/* Right icon */}
        {rightIcon && !loading && (
          <span className="shrink-0" aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

export { Button, buttonVariants };
export type { ButtonProps };