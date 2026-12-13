import type { TodoPriority } from "#lib/types/todo"

/**
 * Single source of truth for priority colors (audit Q6/GĐ5).
 * Previously duplicated with drifting hues (red/amber/blue in Calendar vs
 * red/amber/sky in TodoCard/Dashboard). Low is sky everywhere now.
 * Classes are written out in full so Tailwind can see them.
 */
export interface PriorityStyle {
  label: string
  /** Small solid dot. */
  dot: string
  /** Outlined badge (TodoCard, Dashboard). */
  badge: string
  /** Light tinted chip background + text (Calendar month grid). */
  chip: string
}

export const PRIORITY_STYLES: Record<TodoPriority, PriorityStyle> = {
  high: {
    label: "High",
    dot:   "bg-red-500",
    badge: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    chip:  "bg-red-500/10 text-red-700 dark:text-red-300",
  },
  medium: {
    label: "Medium",
    dot:   "bg-amber-500",
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    chip:  "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  low: {
    label: "Low",
    dot:   "bg-sky-500",
    badge: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
    chip:  "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
}
