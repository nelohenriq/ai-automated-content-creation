import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const inputVariants = cva(
  [
    // Base styles
    "flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm",
    "transition-colors duration-200",
    "placeholder:text-muted-foreground",

    // Focus styles for accessibility
    "focus-ring",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",

    // Disabled state
    "disabled:cursor-not-allowed disabled:opacity-50",

    // File input styling
    "file:border-0 file:bg-transparent file:text-sm file:font-medium",
    "file:text-foreground",

    // Animation
    "animate-fade-in",
  ],
  {
    variants: {
      variant: {
        default: [
          "border-input",
          "hover:border-ring",
        ],
        error: [
          "border-destructive",
          "focus-visible:ring-destructive",
          "hover:border-destructive",
        ],
        success: [
          "border-success",
          "focus-visible:ring-success",
          "hover:border-success",
        ],
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size">,
    VariantProps<typeof inputVariants> {
  /**
   * Input label for accessibility
   */
  label?: string;

  /**
   * Helper text to display below the input
   */
  helperText?: string;

  /**
   * Error message to display below the input
   */
  error?: string;

  /**
   * Success message to display below the input
   */
  success?: string;

  /**
   * Icon to display at the start of the input
   */
  startIcon?: React.ReactNode;

  /**
   * Icon to display at the end of the input
   */
  endIcon?: React.ReactNode;

  /**
   * Whether the input is required
   */
  required?: boolean;

  /**
   * Custom size variant
   */
  size?: "sm" | "default" | "lg";

  /**
   * Full width input
   */
  fullWidth?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({
    className,
    type = "text",
    variant,
    label,
    helperText,
    error,
    success,
    startIcon,
    endIcon,
    required,
    size = "default",
    fullWidth = true,
    id,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    ...props
  }, ref) => {
    // Generate unique IDs for accessibility
    const inputId = id || `input-${React.useId()}`;
    const errorId = error ? `${inputId}-error` : undefined;
    const successId = success ? `${inputId}-success` : undefined;
    const helperId = helperText ? `${inputId}-helper` : undefined;

    // Determine variant based on error/success state
    const computedVariant = error ? "error" : success ? "success" : variant;

    // Combine aria-describedby
    const describedBy = [
      ariaDescribedBy,
      errorId,
      successId,
      helperId,
    ].filter(Boolean).join(" ") || undefined;

    // Size variants
    const sizeClasses = {
      sm: "h-8 px-2 text-xs",
      default: "h-10 px-3 text-sm",
      lg: "h-12 px-4 text-base",
    };

    return (
      <div className={cn("space-y-2", fullWidth ? "w-full" : "w-auto")}>
        {/* Label */}
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              "text-sm font-medium leading-none",
              "peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
              computedVariant === "error" && "text-destructive",
              computedVariant === "success" && "text-success"
            )}
          >
            {label}
            {required && (
              <span className="text-destructive ml-1" aria-label="required">
                *
              </span>
            )}
          </label>
        )}

        {/* Input container */}
        <div className="relative">
          {/* Start icon */}
          {startIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              {startIcon}
            </div>
          )}

          {/* Input field */}
          <input
            ref={ref}
            id={inputId}
            type={type}
            required={required}
            className={cn(
              inputVariants({ variant: computedVariant }),
              sizeClasses[size],
              startIcon && "pl-10",
              endIcon && "pr-10",
              className
            )}
            aria-invalid={ariaInvalid ?? (error ? "true" : "false")}
            aria-describedby={describedBy}
            {...props}
          />

          {/* End icon */}
          {endIcon && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              {endIcon}
            </div>
          )}
        </div>

        {/* Helper text */}
        {helperText && (
          <p
            id={helperId}
            className="text-xs text-muted-foreground"
          >
            {helperText}
          </p>
        )}

        {/* Error message */}
        {error && (
          <p
            id={errorId}
            className="text-xs text-destructive"
            role="alert"
            aria-live="polite"
          >
            {error}
          </p>
        )}

        {/* Success message */}
        {success && (
          <p
            id={successId}
            className="text-xs text-success"
            role="status"
            aria-live="polite"
          >
            {success}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

export { Input, inputVariants };
export type { InputProps };