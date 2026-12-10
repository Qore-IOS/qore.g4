import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Liquid Glass pill buttons. Colours come only from --qc-* / shadcn tokens, so
// light and dark share one definition.
// - `lg-press` (globals.css, components layer): light blooms under the finger
//   or cursor on pointer-down (GlassLight writes --lg-x/--lg-y); opacity only.
// - `lg-sheen`: the static top light of the glass body, drawn under the label,
//   so a consumer's own `bg-*` colour still reads as glass.
// Press scale is instant on pointer-down (global :active rule); hover is gated
// to precise pointers; touch gets a 44px minimum hit area.
const buttonVariants = cva(
  [
    "lg-press inline-flex items-center justify-center whitespace-nowrap rounded-full font-medium",
    "text-[14px] leading-none tracking-[-0.01em] select-none",
    "transition-[background-color,color,opacity] duration-150",
    "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color:var(--qc-focus)]",
    "disabled:pointer-events-none disabled:opacity-40",
    "[&_svg]:shrink-0",
    "[@media(pointer:coarse)]:min-h-[44px]",
  ].join(" "),
  {
    variants: {
      variant: {
        // Prominent glass: bronze tint, white label (≥4.5:1 at every stop).
        default:
          "lg-sheen lg-tinted bg-[color:var(--qc-accent-fill)] text-[color:var(--qc-on-accent)] shadow-[var(--qc-accent-glass-shadow)]",
        destructive:
          "lg-sheen lg-tinted bg-destructive text-destructive-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.32),inset_0_0_0_1px_rgba(255,255,255,0.12),0_1px_2px_rgba(120,20,10,0.25),0_8px_20px_-8px_rgba(201,55,44,0.55)]",
        // Clear glass with a light-catching edge.
        outline:
          "lg-sheen border-[0.5px] border-[color:var(--qc-glass-edge)] bg-[color:var(--qc-glass-control)] text-[color:var(--qc-ink1)] shadow-[var(--qc-clay-flat)]",
        secondary:
          "lg-sheen bg-[color:var(--qc-glass-control)] text-[color:var(--qc-ink1)] shadow-[var(--qc-clay-flat)]",
        // No body at rest; the glass appears under the pointer.
        ghost:
          "bg-transparent text-[color:var(--qc-ink1)] [@media(hover:hover)]:hover:bg-[color:var(--qc-glass-control)]",
        link: "rounded-md text-[color:var(--qc-accent-fill)] underline-offset-4 hover:underline dark:text-[color:var(--qc-accent)]",
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 px-3 text-[13px]",
        lg: "h-11 px-6 text-[15px]",
        icon: "h-9 w-9 [@media(pointer:coarse)]:min-w-[44px]",
        // Icon-only on phones, icon + label from `sm` up.
        "icon-mobile": "h-9 w-9 sm:w-auto sm:px-4 [@media(pointer:coarse)]:min-w-[44px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  // Hide text on mobile, show only icon
  mobileIconOnly?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, mobileIconOnly = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"

    // If mobileIconOnly, wrap text children to hide on mobile
    const processedChildren = mobileIconOnly ? (
      React.Children.map(children, (child) => {
        if (typeof child === 'string') {
          return <span className="hidden sm:inline">{child}</span>
        }
        if (React.isValidElement(child) && typeof child.type === 'function') {
          // Likely an icon component - keep visible
          return child
        }
        if (React.isValidElement(child) && child.type === 'span') {
          return React.cloneElement(child as React.ReactElement<any>, {
            className: cn((child.props as any).className, "hidden sm:inline")
          })
        }
        return child
      })
    ) : children

    return (
      <Comp
        className={cn(
          buttonVariants({ variant, size, className }),
          mobileIconOnly && "sm:w-auto"
        )}
        ref={ref}
        {...props}
      >
        {processedChildren}
      </Comp>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
