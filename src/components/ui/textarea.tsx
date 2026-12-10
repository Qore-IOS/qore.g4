
import * as React from "react"

import { cn } from "@/lib/utils"

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-[var(--qc-radius-sm)] border-[0.5px] border-[color:var(--qc-line)] bg-[color:var(--qc-fill-2)] px-3 py-2 text-base sm:text-sm text-[color:var(--qc-ink1)] placeholder:text-[color:var(--qc-ink3)] transition-[background-color,border-color] duration-150 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-0 focus-visible:outline-[color:var(--qc-focus)] focus-visible:border-[color:var(--qc-accent)] focus-visible:bg-[color:var(--qc-surface)] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
