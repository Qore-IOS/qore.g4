"use client"

import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"

import { cn } from "@/lib/utils"

const Tabs = TabsPrimitive.Root

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      // Segmented control (reference #seg): tinted track, raised selected segment.
      "inline-flex h-9 items-center justify-center gap-0.5 rounded-[11px] bg-[color:var(--qc-fill)] p-[3px] text-[color:var(--qc-ink2)]",
      "[@media(pointer:coarse)]:h-11",
      className
    )}
    {...props}
    onFocus={(e) => e.preventDefault()}
  />
))
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "inline-flex h-full items-center justify-center whitespace-nowrap rounded-[8px] px-3 text-[13px] font-medium tracking-[-0.005em]",
      "transition-[background-color,color] duration-150",
      "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-1 focus-visible:outline-[color:var(--qc-focus)]",
      "disabled:pointer-events-none disabled:opacity-50",
      "[@media(hover:hover)]:hover:text-[color:var(--qc-ink1)]",
      // Selected segment is a glass lozenge on the recessed track.
      "data-[state=active]:bg-[color:var(--qc-surface-hi)] data-[state=active]:bg-[image:var(--qc-glass-sheen)] data-[state=active]:text-[color:var(--qc-ink1)] data-[state=active]:shadow-[var(--qc-clay-flat)]",
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-3 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color:var(--qc-focus)]",
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsList, TabsTrigger, TabsContent }