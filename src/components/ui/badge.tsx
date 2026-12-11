import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2 py-0.5 text-[11.5px] font-semibold leading-[1.35] tracking-[-0.003em] tabular-nums transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color:var(--qc-focus)]",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[color:var(--qc-accent-fill)] text-[color:var(--qc-on-accent)] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]",
        secondary:
          "border-[color:var(--qc-glass-edge)] bg-[color:var(--qc-glass-control)] text-[color:var(--qc-ink1)]",
        destructive:
          "border-transparent bg-destructive/[0.12] text-[color:var(--qc-danger)]",
        outline: "border-[color:var(--qc-line)] text-[color:var(--qc-ink1)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
