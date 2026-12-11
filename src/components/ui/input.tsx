
import * as React from "react"

import { cn } from "@/lib/utils"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          // Filled Apple field: tinted fill + hairline; focus returns to the
          // surface with a bronze ring. 16px text on phones avoids iOS zoom.
          "flex h-10 w-full rounded-[var(--qc-radius-sm)] border-[0.5px] border-[color:var(--qc-line)] bg-[color:var(--qc-fill-2)] px-3 py-2 text-base sm:text-sm text-[color:var(--qc-ink1)]",
          "file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[color:var(--qc-ink3)]",
          "transition-[background-color,border-color] duration-150",
          "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-0 focus-visible:outline-[color:var(--qc-focus)] focus-visible:border-[color:var(--qc-accent)] focus-visible:bg-[color:var(--qc-surface)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "[@media(pointer:coarse)]:min-h-[44px]",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
