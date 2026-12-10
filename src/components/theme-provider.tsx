"use client"

import * as React from "react"
import { MotionConfig } from "framer-motion"
import { ThemeProvider as NextThemesProvider } from "next-themes"
import type { ThemeProviderProps } from "next-themes/dist/types"
import { GlassLight } from "@/components/glass-light"

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider {...props}>
      {/* One app-wide reduced-motion switch (apple-design implementation.md §3):
          with the OS setting on, Framer drops transforms and keeps opacity. */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
      {/* Liquid Glass: light blooms under the finger/cursor on glass controls. */}
      <GlassLight />
    </NextThemesProvider>
  )
}
