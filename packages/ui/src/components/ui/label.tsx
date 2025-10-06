import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const labelVariants = cva(
  [
    // Base styles
    "text-sm font-medium leading-none",
    "peer-disabled:cursor-not-allowed peer-disabled:opacity-70",

    // Animation
    "animate-fade-in",
  ],
  {
    variants: {
      variant: {
        default: "text-foreground",
        error: "text-destructive",
        success: "text-success",
        warning: "text-warning",
        info: "text-info",
      },
      size: {
        sm: "text-xs",
        default: "text-sm",
        lg: "text-base",
      },
      required: {
        true: "",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      required: false,
    },
  }
);

export interface LabelProps
  extends React.LabelHTMLAttributes<HTMLLabelElement>,
    VariantProps<typeof labelVariants> {
  /**
   * Label text content
   */
  children?: React.ReactNode;

  /**
   * Whether the field is required
   * Shows an asterisk (*) after the label
   */
  required?: boolean;

  /**
   * Custom required indicator
   */
  requiredIndicator?: React.ReactNode;

  /**
   * Optional helper text to display below the label
   */
  helperText?: string;

  /**
   * Whether to show the helper text in muted color
   */
  mutedHelper?: boolean;
}

const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({
    className,
    variant,
    size,
    required = false,
    requiredIndicator,
    helperText,
    mutedHelper = true,
    children,
    ...props
  }, ref) => {
    const labelId = `label-${React.useId()}`;
    const helperId = helperText ? `${labelId}-helper` : undefined;

    return (
      <div className="space-y-1">
        <label
          ref={ref}
          className={cn(labelVariants({ variant, size, required }), className)}
          {...props}
        >
          {children}
          {required && (
            <span
              className="text-destructive ml-1"
              aria-label="required"
            >
              {requiredIndicator || "*"}
            </span>
          )}
        </label>

        {helperText && (
          <p
            id={helperId}
            className={cn(
              "text-xs",
              mutedHelper ? "text-muted-foreground" : "text-foreground"
            )}
          >
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Label.displayName = "Label";

export { Label, labelVariants };
export type { LabelProps };