"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface SwitchProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onCheckedChange?: (checked: boolean) => void;
}

/**
 * Apple-style switch over a native checkbox (keeps form/keyboard semantics).
 * The knob moves with `transform` only; colours come from tokens, so light
 * and dark share one definition. Touch gets a 44px hit area around the
 * 38×22 visual track.
 */
const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, checked, onCheckedChange, onChange, disabled, ...props }, ref) => {

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onCheckedChange?.(e.target.checked);
      onChange?.(e);
    };

    return (
      <span
        className={cn(
          "group/switch relative inline-flex h-[22px] w-[38px] shrink-0 items-center",
          disabled && "opacity-50",
          className
        )}
      >
        <input
          type="checkbox"
          role="switch"
          className="peer absolute inset-0 z-[1] m-0 h-full w-full cursor-pointer appearance-none rounded-full opacity-0 disabled:cursor-not-allowed [@media(pointer:coarse)]:-inset-[11px] [@media(pointer:coarse)]:h-[44px] [@media(pointer:coarse)]:w-[60px]"
          checked={checked}
          onChange={handleChange}
          disabled={disabled}
          ref={ref}
          {...props}
        />
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 rounded-full bg-[color:var(--qc-fill)] transition-colors duration-200",
            // visionOS/iOS: açık anahtar sistem yeşili.
            "peer-checked:bg-[color:var(--qc-toggle-on)]",
            "peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[color:var(--qc-focus)]"
          )}
        />
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute left-[2px] top-[2px] h-[18px] w-[18px] rounded-full bg-white",
            "shadow-[0_0_0_0.5px_rgba(0,0,0,0.04),0_2px_4px_rgba(0,0,0,0.18)]",
            "transition-transform duration-200 ease-in-out motion-reduce:transition-none",
            "peer-checked:translate-x-[16px]"
          )}
        />
      </span>
    )
  }
)
Switch.displayName = "Switch"

export { Switch }
