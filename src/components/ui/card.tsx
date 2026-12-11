
import * as React from "react"

import { cn } from "@/lib/utils"

// Card: Liquid Glass content surface — translucent body over the ambient
// backdrop, 135° sheen, a light-catching edge and a warm soft shadow. No
// backdrop-filter: cards sit in the content layer (see globals.css, LIQUID
// GLASS). Tokens only, so light and dark share one definition.
const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "rounded-[var(--qc-radius)] border-[0.5px] border-[color:var(--qc-glass-edge)] bg-[color:var(--qc-surface)] bg-[image:var(--qc-glass-sheen)] text-card-foreground shadow-[var(--qc-clay)]",
      className
    )}
    {...props}
  />
))
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "flex flex-col space-y-1 sm:space-y-1.5",
      // Responsive padding: smaller on mobile, larger on desktop
      "p-4 sm:p-5 md:p-6",
      className
    )}
    {...props}
  />
))
CardHeader.displayName = "CardHeader"

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      // Responsive text size
      "text-[17px] sm:text-lg md:text-xl font-semibold leading-tight tracking-[-0.015em]",
      className
    )}
    {...props}
  />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-[13px] sm:text-sm leading-snug text-muted-foreground", className)}
    {...props}
  />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      // Responsive padding: smaller on mobile, larger on desktop
      "p-4 pt-0 sm:p-5 sm:pt-0 md:p-6 md:pt-0",
      className
    )}
    {...props}
  />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "flex items-center",
      // Responsive padding: smaller on mobile, larger on desktop
      "p-4 pt-0 sm:p-5 sm:pt-0 md:p-6 md:pt-0",
      className
    )}
    {...props}
  />
))
CardFooter.displayName = "CardFooter"

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent }
