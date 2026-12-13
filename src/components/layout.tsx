import { useEffect } from "react"
import { Outlet, useLocation } from "react-router"
import { AppSidebar } from "#components/app-sidebar"
import { AppHeader } from "#components/app-header"
import { CommandPalette } from "#components/command-palette"
import { SidebarInset, SidebarProvider } from "#components/ui/sidebar"
import { syncTodos } from "#lib/sync"
import { getAppMode } from "#lib/config"

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (getAppMode() === "cloud") {
      syncTodos().catch((err) => console.warn("Startup sync failed:", err))
    }
  }, [])
  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <AppSidebar />
      <SidebarInset className="min-h-0 overflow-hidden">
        <AppHeader />
        <main className="flex-1 min-h-0 min-w-0 overflow-auto p-4 sm:p-6">
          {/* Shared content measure (audit Q7): every module lives in the
              same centered max-w-6xl column; Notes/Projects cancel the
              padding with -m-4/-m-6 for their full-height master-detail. */}
          <div key={pathname} className="nova-page-in mx-auto h-full w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
        <CommandPalette />
      </SidebarInset>
    </SidebarProvider>
  )
}
