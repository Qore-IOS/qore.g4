import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-[10px] bg-[color:var(--qc-fill)] motion-reduce:animate-none", className)}
      {...props}
    />
  )
}

export { Skeleton }
