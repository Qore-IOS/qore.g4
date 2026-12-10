import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Apple-style pill buttons. Colours come only from --qc-* / shadcn tokens, so
// light and dark share one definition. Press feedback is instant on
// pointer-down (global `scale` on :active in globals.css); hover tints are
// gated to precise pointers; touch gets a 44px minimum hit area.
const buttonVariants = cva(
  [
    "inline-flex items-center justify-center whitespace-nowrap rounded-full font-medium",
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
        default:
          "bg-[color:var(--qc-accent-fill)] text-[color:var(--qc-on-accent)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_1px_2px_rgba(0,0,0,0.12)] [@media(hover:hover)]:hover:bg-[color-mix(in_srgb,var(--qc-accent-fill)_88%,#fff)]",
        destructive:
          "bg-destructive text-destructive-foreground [@media(hover:hover)]:hover:bg-destructive/90",
        outline:
          "border-[0.5px] border-[color:var(--qc-line)] bg-[color:var(--qc-surface)] text-[color:var(--qc-ink1)] shadow-[var(--qc-clay-flat)] [@media(hover:hover)]:hover:bg-[color:var(--qc-surface2)]",
        secondary:
          "bg-[color:var(--qc-fill)] text-[color:var(--qc-ink1)] [@media(hover:hover)]:hover:bg-[color:var(--qc-fill-2)]",
        ghost:
          "bg-transparent text-[color:var(--qc-ink1)] [@media(hover:hover)]:hover:bg-[color:var(--qc-fill-2)]",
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
