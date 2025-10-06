import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  [
    // Base styles
    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
    "transition-colors duration-200",

    // Animation
    "animate-fade-in",
  ],
  {
    variants: {
      variant: {
        default: [
          "border-transparent bg-primary text-primary-foreground",
          "hover:bg-primary/80",
        ],
        secondary: [
          "border-transparent bg-secondary text-secondary-foreground",
          "hover:bg-secondary/80",
        ],
        destructive: [
          "border-transparent bg-destructive text-destructive-foreground",
          "hover:bg-destructive/80",
        ],
        outline: [
          "border-border text-foreground",
          "hover:bg-accent hover:text-accent-foreground",
        ],
        success: [
          "border-transparent bg-success text-success-foreground",
          "hover:bg-success/80",
        ],
        warning: [
          "border-transparent bg-warning text-warning-foreground",
          "hover:bg-warning/80",
        ],
        info: [
          "border-transparent bg-info text-info-foreground",
          "hover:bg-info/80",
        ],
      },
      size: {
        sm: "px-2 py-0 text-xs",
        default: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  /**
   * Badge content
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
   * Whether to remove the badge animation
   */
  noAnimation?: boolean;

  /**
   * Custom ARIA label for screen readers
   */
  "aria-label"?: string;
}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({
    className,
    variant,
    size,
    leftIcon,
    rightIcon,
    noAnimation = false,
    "aria-label": ariaLabel,
    children,
    ...props
  }, ref) => {
    const badgeId = `badge-${React.useId()}`;

    return (
      <div
        ref={ref}
        className={cn(
          badgeVariants({ variant, size }),
          noAnimation && "animate-none",
          className
        )}
        role="status"
        aria-label={ariaLabel || (typeof children === "string" ? children : undefined)}
        aria-describedby={ariaLabel ? badgeId : undefined}
        {...props}
      >
        {/* Screen reader description */}
        {ariaLabel && (
          <span id={badgeId} className="sr-only">
            {ariaLabel}
          </span>
        )}

        {/* Left icon */}
        {leftIcon && (
          <span className="mr-1 shrink-0" aria-hidden="true">
            {leftIcon}
          </span>
        )}

        {/* Badge content */}
        <span>{children}</span>

        {/* Right icon */}
        {rightIcon && (
          <span className="ml-1 shrink-0" aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </div>
    );
  }
);

Badge.displayName = "Badge";

export { Badge, badgeVariants };
export type { BadgeProps };