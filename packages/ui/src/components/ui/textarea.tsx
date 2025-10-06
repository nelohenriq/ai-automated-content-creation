import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const textareaVariants = cva(
  [
    // Base styles
    "flex min-h-[80px] w-full rounded-md border bg-background px-3 py-2 text-sm",
    "transition-colors duration-200",
    "placeholder:text-muted-foreground",

    // Focus styles for accessibility
    "focus-ring",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",

    // Disabled state
    "disabled:cursor-not-allowed disabled:opacity-50",

    // Resize behavior
    "resize-vertical",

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
      size: {
        sm: "min-h-[60px] px-2 text-xs",
        default: "min-h-[80px] px-3 text-sm",
        lg: "min-h-[120px] px-4 text-base",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {
  /**
   * Textarea label for accessibility
   */
  label?: string;

  /**
   * Helper text to display below the textarea
   */
  helperText?: string;

  /**
   * Error message to display below the textarea
   */
  error?: string;

  /**
   * Success message to display below the textarea
   */
  success?: string;

  /**
   * Character count display
   */
  showCharCount?: boolean;

  /**
   * Maximum character count
   */
  maxLength?: number;

  /**
   * Whether the textarea is required
   */
  required?: boolean;

  /**
   * Full width textarea
   */
  fullWidth?: boolean;

  /**
   * Auto-resize behavior
   */
  autoResize?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({
    className,
    variant,
    size,
    label,
    helperText,
    error,
    success,
    showCharCount = false,
    maxLength,
    required,
    fullWidth = true,
    autoResize = false,
    id,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    value,
    ...props
  }, ref) => {
    // Generate unique IDs for accessibility
    const textareaId = id || `textarea-${React.useId()}`;
    const errorId = error ? `${textareaId}-error` : undefined;
    const successId = success ? `${textareaId}-success` : undefined;
    const helperId = helperText ? `${textareaId}-helper` : undefined;
    const charCountId = showCharCount ? `${textareaId}-charcount` : undefined;

    // Determine variant based on error/success state
    const computedVariant = error ? "error" : success ? "success" : variant;

    // Combine aria-describedby
    const describedBy = [
      ariaDescribedBy,
      errorId,
      successId,
      helperId,
      charCountId,
    ].filter(Boolean).join(" ") || undefined;

    // Current character count
    const currentLength = String(value || "").length;
    const isOverLimit = maxLength ? currentLength > maxLength : false;

    // Auto-resize effect
    React.useEffect(() => {
      if (autoResize && ref && typeof ref !== "function" && ref.current) {
        const textarea = ref.current;
        textarea.style.height = "auto";
        textarea.style.height = `${textarea.scrollHeight}px`;
      }
    }, [value, autoResize, ref]);

    return (
      <div className={cn("space-y-2", fullWidth ? "w-full" : "w-auto")}>
        {/* Label */}
        {label && (
          <label
            htmlFor={textareaId}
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

        {/* Textarea field */}
        <textarea
          ref={ref}
          id={textareaId}
          required={required}
          maxLength={maxLength}
          className={cn(
            textareaVariants({ variant: computedVariant, size }),
            autoResize && "resize-none overflow-hidden",
            className
          )}
          aria-invalid={ariaInvalid ?? (error ? "true" : "false")}
          aria-describedby={describedBy}
          value={value}
          {...props}
        />

        {/* Bottom content area */}
        <div className="flex justify-between items-start gap-2">
          {/* Helper text and messages */}
          <div className="flex-1 space-y-1">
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

          {/* Character count */}
          {showCharCount && (
            <div
              id={charCountId}
              className={cn(
                "text-xs",
                isOverLimit ? "text-destructive" : "text-muted-foreground"
              )}
              aria-live="polite"
            >
              {currentLength}
              {maxLength && ` / ${maxLength}`}
            </div>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

export { Textarea, textareaVariants };
export type { TextareaProps };