import { useLocation } from "react-router"
import { Search } from "lucide-react"
import { Button } from "#components/ui/button"
import { SidebarTrigger } from "#components/ui/sidebar"
import { useCommandPaletteStore } from "#store/command-palette"
import { Separator } from "#components/ui/separator"
import { navTitleForPath } from "#lib/nav"
import { ThemeToggle } from "#components/theme-toggle"
import { CloudSyncButton } from "#components/cloud-sync-button"
import { getAppMode } from "#lib/config"

export function AppHeader() {
  const { pathname } = useLocation()
  const title = navTitleForPath(pathname)
  const setCommandPaletteOpen = useCommandPaletteStore(s => s.setOpen)

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b transition-[width,height] duration-200 ease-out group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <div className="flex items-center gap-2 px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        {/* Short page title for orientation; the primary h1 + description
            lives in the content area (PageHeader). */}
        <span className="text-sm font-medium">{title}</span>
      </div>
      <div className="ml-auto flex items-center gap-1 px-4">
        <Button
          variant="outline"
          size="sm"
          className="mr-1 h-8 gap-2 text-muted-foreground hover:text-foreground"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Search and commands (Ctrl+K)"
        >
          <Search className="size-3.5" />
          <span className="hidden md:inline">Search…</span>
          <kbd className="pointer-events-none hidden h-5 items-center gap-0.5 rounded-sm border bg-muted px-1.5 font-mono text-[10px] font-medium sm:flex">
            Ctrl K
          </kbd>
        </Button>
        {getAppMode() === "cloud" && <CloudSyncButton />}
        <ThemeToggle />
      </div>
    </header>
  )
}
