import { NavLink } from "react-router"
import { Home, Link, ListTodo, CalendarDays, Flame, FolderKanban, ClipboardList, NotebookPen } from "lucide-react"

import logoLight from "#assets/logo-light.svg"
import logoDark from "#assets/logo-dark.svg"
import { NavUser } from "#components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "#components/ui/sidebar"

const items = [
  { title: "Dashboard",        to: "/dashboard", icon: Home          },
  { title: "Todo",             to: "/todo",      icon: ListTodo      },
  { title: "Calendar",         to: "/calendar",  icon: CalendarDays  },
  { title: "Habits",           to: "/habits",    icon: Flame         },
  { title: "Save Links",       to: "/links",     icon: Link          },
  { title: "Project Planner", to: "/projects",  icon: FolderKanban  },
  { title: "Work Log",        to: "/work-log",  icon: ClipboardList },
  { title: "Notes",           to: "/notes",     icon: NotebookPen   },
]

export function AppSidebar() {
  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <NavLink to="/dashboard" aria-label="NOVA Planner — go to Dashboard">
                <img src={logoLight} alt="" className="size-8 shrink-0 dark:hidden" />
                <img src={logoDark} alt="" className="hidden size-8 shrink-0 dark:block" />
                <span className="text-base font-semibold tracking-tight">NOVA Planner</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <NavLink to={item.to}>
                    {({ isActive }) => (
                      <SidebarMenuButton isActive={isActive}>
                        <item.icon />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    )}
                  </NavLink>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
