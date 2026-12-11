import { useEffect, useState } from "react"
import { useNavigate } from "react-router"
import { ChevronsUpDown, RefreshCw, Unplug, Download, Upload, UserPen } from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "#components/ui/avatar"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "#components/ui/alert-dialog"
import { Button } from "#components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "#components/ui/sidebar"
import { clearAll, getAppMode } from "#lib/config"
import { getProfile, type UserProfile } from "#lib/profile"
import { syncTodos } from "#lib/sync"
import { exportDb, importDb } from "#lib/db"
import { cn } from "#lib/utils"
import { save, open } from "@tauri-apps/plugin-dialog"
import { ProfileDialog } from "#components/profile-dialog"

function backupFileName() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `nova-planner-backup-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.db`
}

export function NavUser() {
  const { isMobile } = useSidebar()
  const navigate     = useNavigate()
  const isCloud      = getAppMode() === "cloud"

  const [profile,   setProfile]   = useState<UserProfile | null>(null)
  const [profileDialogOpen, setProfileDialogOpen] = useState(false)
  const [importSrc, setImportSrc] = useState<string | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [busy,      setBusy]      = useState(false)

  const [syncLabel,  setSyncLabel]  = useState("Sync")
  const [syncing,    setSyncing]    = useState(false)
  const [syncStatus, setSyncStatus] = useState<"idle" | "done" | "error">("idle")

  useEffect(() => {
    getProfile().then(setProfile)
  }, [])

  async function handleSync() {
    if (syncing) return
    setSyncing(true); setSyncLabel("Syncing...")
    try {
      await syncTodos()
      setSyncStatus("done"); setSyncLabel("Synced")
      setTimeout(() => { setSyncing(false); setSyncStatus("idle"); setSyncLabel("Sync") }, 3000)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error("Sync error:", msg)
      setSyncStatus("error"); setSyncLabel(msg)
      setTimeout(() => { setSyncing(false); setSyncStatus("idle"); setSyncLabel("Sync") }, 5000)
    }
  }

  /** Returns true when a backup file was actually written. */
  async function handleExport(): Promise<boolean> {
    const dest = await save({
      defaultPath: backupFileName(),
      filters: [{ name: "SQLite Database", extensions: ["db"] }],
    })
    if (!dest) return false
    try {
      await exportDb(dest)
      toast.success("Backup exported")
      return true
    } catch (err) {
      console.error("Export failed:", err)
      toast.error("Couldn't export your backup. Please try a different location.")
      return false
    }
  }

  async function handlePickImport() {
    const src = await open({
      multiple: false,
      filters: [{ name: "SQLite Database", extensions: ["db"] }],
    })
    if (src) setImportSrc(src as string)
  }

  async function handleConfirmImport() {
    if (!importSrc || busy) return
    setBusy(true)
    try {
      await importDb(importSrc)
      window.location.reload()
    } catch (err) {
      console.error("Import failed:", err)
      toast.error("Couldn't import that file. Your current data hasn't been changed.")
      setBusy(false)
      setImportSrc(null)
    }
  }

  function handleConfirmReset() {
    clearAll()
    navigate("/setup", { replace: true })
  }

  const name     = profile?.name ?? "—"
  const subtitle = profile?.email ? profile.email : "On this device"
  const initials = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()

  const avatar = (
    <Avatar className="h-8 w-8 rounded-lg">
      <AvatarFallback className="rounded-lg bg-primary/15 font-semibold text-accent-ink">
        {initials}
      </AvatarFallback>
    </Avatar>
  )

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                {avatar}
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{name}</span>
                  <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
                </div>
                <ChevronsUpDown className="ml-auto size-4" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
              side={isMobile ? "bottom" : "right"}
              align="end"
              sideOffset={4}
            >
              {/* User info header */}
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  {avatar}
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{name}</span>
                    <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
                  </div>
                </div>
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              <DropdownMenuItem onSelect={() => setProfileDialogOpen(true)}>
                <UserPen />
                Edit profile
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {/* Cloud: Sync */}
              {isCloud && (
                <DropdownMenuItem
                  onSelect={handleSync}
                  className={cn(
                    syncStatus === "done"  && "text-green-500 focus:text-green-500",
                    syncStatus === "error" && "text-destructive focus:text-destructive",
                  )}
                >
                  <RefreshCw className={cn("size-4", syncing && "animate-spin")} />
                  {syncLabel}
                </DropdownMenuItem>
              )}

              {/* Local: Export / Import */}
              {!isCloud && (
                <>
                  <DropdownMenuItem onSelect={() => void handleExport()}>
                    <Download />
                    Export database
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void handlePickImport()}>
                    <Upload />
                    Import database
                  </DropdownMenuItem>
                </>
              )}

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onSelect={() => setResetOpen(true)}
                className="text-destructive focus:text-destructive"
              >
                <Unplug />
                {isCloud ? "Disconnect database" : "Reset & change mode"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      {/* Import confirmation — destructive, replaces everything */}
      <AlertDialog open={importSrc !== null} onOpenChange={open => { if (!open && !busy) setImportSrc(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace all current data?</AlertDialogTitle>
            <AlertDialogDescription>
              Importing will replace everything currently in NOVA Planner — tasks,
              notes, projects, habits and settings — with the contents of the file
              you chose. This can't be undone. We recommend exporting a backup of
              your current data first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <Button variant="outline" disabled={busy} onClick={() => void handleExport()}>
              <Download className="size-4" />
              Export backup first
            </Button>
            <AlertDialogAction
              disabled={busy}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={e => { e.preventDefault(); void handleConfirmImport() }}
            >
              {busy ? "Importing…" : "Replace data"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset confirmation */}
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isCloud ? "Disconnect this database?" : "Reset and change mode?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {isCloud
                ? "NOVA will forget the connection settings on this device and return to setup. Your data stays in the database."
                : "NOVA will return to the setup screen so you can choose how your data is stored. Your local data stays on this device, but exporting a backup first is a good idea."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            {!isCloud && (
              <Button variant="outline" onClick={() => void handleExport()}>
                <Download className="size-4" />
                Export backup first
              </Button>
            )}
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={handleConfirmReset}
            >
              {isCloud ? "Disconnect" : "Reset"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ProfileDialog
        open={profileDialogOpen}
        onOpenChange={setProfileDialogOpen}
        onSaved={profile => {
          setProfile(profile)
          toast.success("Profile saved")
        }}
      />
    </>
  )
}
