import type { ReactNode } from "react"
import { cn } from "#lib/utils"

interface PageHeaderProps {
  title: string
  description?: string
  /** Toolbar actions (search, primary button…) aligned to the right. */
  children?: ReactNode
  className?: string
}

/**
 * The one page-title treatment for every module (audit Q2): an h1 at
 * 22px semibold with a muted description line. The app header keeps a
 * short page title for orientation; this is the primary heading.
 */
export function PageHeader({ title, description, children, className }: PageHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-4 gap-y-3", className)}>
      <div className="min-w-0">
        <h1 className="text-[22px] font-semibold leading-tight tracking-tight">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      )}
    </div>
  )
}
