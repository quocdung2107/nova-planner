import {
  CalendarDays,
  ClipboardList,
  Flame,
  FolderKanban,
  Home,
  Link,
  ListTodo,
  NotebookPen,
  type LucideIcon,
} from "lucide-react"

/**
 * Single source of truth for module names/routes, shared by the sidebar,
 * the header page title and the Ctrl+K palette so the three never drift
 * apart (audit GĐ4: "Todo / Save Links / Project Planner" vs palette names).
 */
export interface NavItem {
  title: string
  to: string
  icon: LucideIcon
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

/** Grouped by rhythm of use: Today / Capture / Plan. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Today",
    items: [
      { title: "Dashboard", to: "/dashboard", icon: Home },
      { title: "Calendar",  to: "/calendar",  icon: CalendarDays },
      { title: "Habits",    to: "/habits",    icon: Flame },
    ],
  },
  {
    label: "Capture",
    items: [
      { title: "Tasks", to: "/todo",  icon: ListTodo },
      { title: "Notes", to: "/notes", icon: NotebookPen },
      { title: "Links", to: "/links", icon: Link },
    ],
  },
  {
    label: "Plan",
    items: [
      { title: "Projects", to: "/projects", icon: FolderKanban },
      { title: "Work Log", to: "/work-log", icon: ClipboardList },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap(g => g.items)

export function navTitleForPath(pathname: string): string {
  return NAV_ITEMS.find(item => item.to === pathname)?.title ?? "NOVA Planner"
}
