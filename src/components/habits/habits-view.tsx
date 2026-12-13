import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router"
import { addDays, format } from "date-fns"
import { Check, Flame, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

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
import { Button, buttonVariants } from "#components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/ui/tooltip"
import { PageHeader } from "#components/page-header"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#components/ui/dialog"
import { Input } from "#components/ui/input"
import { Label } from "#components/ui/label"
import { Skeleton } from "#components/ui/skeleton"
import { cn } from "#lib/utils"
import { createHabit, updateHabit, deleteHabit, currentStreak, weeklyDoneCount, toDateString, todayString } from "#lib/habits"
import type { Habit } from "#lib/types/habit"
import { useHabitsStore } from "#store/habits"
import { DEFAULT_HABIT_COLOR, HABIT_COLOR_KEYS, habitColor } from "./habit-colors"

export function HabitsView() {
  const habits      = useHabitsStore(s => s.habits)
  const logsByHabit = useHabitsStore(s => s.logsByHabit)
  const loading     = useHabitsStore(s => s.loading)
  const { loadHabits, addHabit, patchHabit, removeHabit, toggleLog } = useHabitsStore.getState()

  const [dialogOpen, setDialogOpen]   = useState(false)
  const [editing, setEditing]         = useState<Habit | null>(null)
  const [name, setName]               = useState("")
  const [color, setColor]             = useState(DEFAULT_HABIT_COLOR)
  const [saving, setSaving]           = useState(false)
  const [deleting, setDeleting]       = useState<Habit | null>(null)

  useEffect(() => { loadHabits() }, [loadHabits])

  // Ctrl+K "New habit" deep link: ?new=1 opens the create dialog once.
  const [searchParams, setSearchParams] = useSearchParams()
  useEffect(() => {
    if (!searchParams.has("new")) return
    const next = new URLSearchParams(searchParams)
    next.delete("new")
    setSearchParams(next, { replace: true })
    openCreate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const today = todayString()
  // Last 7 days, oldest -> today, for the strip.
  const last7 = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6)),
    []
  )
  // Last 35 days (5 weeks) for the heatmap — the store already loads this
  // exact window of logs, so no extra query is needed.
  const last35 = useMemo(
    () => Array.from({ length: 35 }, (_, i) => addDays(new Date(), i - 34)),
    []
  )
  const doneToday = habits.filter(h => (logsByHabit[h.id] ?? []).includes(today)).length

  function openCreate() {
    setEditing(null)
    setName("")
    setColor(DEFAULT_HABIT_COLOR)
    setDialogOpen(true)
  }

  function openEdit(habit: Habit) {
    setEditing(habit)
    setName(habit.name)
    setColor(habit.color)
    setDialogOpen(true)
  }

  async function handleSave() {
    const trimmed = name.trim()
    if (!trimmed) return
    setSaving(true)
    try {
      if (editing) {
        await updateHabit(editing.id, { name: trimmed, color })
        patchHabit(editing.id, { name: trimmed, color })
      } else {
        const created = await createHabit({ name: trimmed, color })
        addHabit(created)
      }
      setDialogOpen(false)
    } catch (err) {
      console.error("Failed to save habit:", err)
      toast.error("Failed to save habit")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleting) return
    const id = deleting.id
    setDeleting(null)
    removeHabit(id)
    try {
      await deleteHabit(id)
    } catch (err) {
      console.error("Failed to delete habit:", err)
      loadHabits() // revert on failure
    }
  }

  if (loading && habits.length === 0) {
    return (
      <div className="space-y-4" aria-label="Loading your habits">
        <PageHeader title="Habits" description="Small steps, every day. Keep the streak going." />
        {[0, 1, 2].map(i => (
          <div key={i} className="rounded-xl border bg-card shadow-xs p-4">
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-3 rounded-full" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="ml-auto h-4 w-24" />
            </div>
            <div className="mt-4 flex gap-2">
              {[0, 1, 2, 3, 4, 5, 6].map(d => <Skeleton key={d} className="size-9 rounded-full" />)}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Habits" description="Small steps, every day. Keep the streak going.">
        <Button size="sm" className="h-8" onClick={openCreate}>
          <Plus className="size-3.5" />
          Add habit
        </Button>
      </PageHeader>

      {habits.length > 0 && (
        <p className="text-sm text-muted-foreground" role="status">
          <span className="font-semibold text-foreground">{doneToday}/{habits.length}</span> done today
          {doneToday === habits.length
            ? " — all habits complete. Nice work!"
            : doneToday === 0
              ? " — start with one small step."
              : " — keep going."}
        </p>
      )}

      {habits.length === 0 ? (
        <div className="rounded-xl border border-dashed px-6 py-12 text-center">
          <Flame className="mx-auto mb-3 size-8 text-muted-foreground" />
          <p className="font-medium">No habits yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Small steps, every day. Add your first habit and tap the circles to keep your streak going.
          </p>
          <Button size="sm" className="mt-4" onClick={openCreate}>
            <Plus className="size-3.5" />
            Add habit
          </Button>
        </div>
      ) : (
        habits.map(habit => {
          const dates  = new Set(logsByHabit[habit.id] ?? [])
          const streak = currentStreak(dates, today)
          const week   = weeklyDoneCount(dates, today)
          const colors = habitColor(habit.color)
          return (
            <div key={habit.id} className="rounded-xl border bg-card shadow-xs p-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className={cn("size-3 shrink-0 rounded-full", colors.dot)} />
                  <span className="truncate font-medium">{habit.name}</span>
                </div>

                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1" title="Current streak">
                    <Flame className={cn("size-4", streak > 0 && "text-orange-500")} />
                    {streak > 0 ? `${streak} day${streak === 1 ? "" : "s"}` : "Start today"}
                  </span>
                  <span title="Done in the last 7 days">{week}/7 this week</span>
                  <DropdownMenu>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`More actions for ${habit.name}`} className="size-7">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                      </TooltipTrigger>
                      <TooltipContent>More actions</TooltipContent>
                    </Tooltip>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => openEdit(habit)}>
                        <Pencil />
                        Edit habit
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(habit)}>
                        <Trash2 />
                        Delete habit
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-start gap-x-8 gap-y-4">
              {/* Last 7 days strip */}
              <div className="flex items-center gap-2">
                {last7.map(day => {
                  const key     = toDateString(day)
                  const done    = dates.has(key)
                  const isToday = key === today
                  return (
                    <div key={key} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleLog(habit.id, key)}
                        aria-label={`${habit.name} on ${format(day, "EEEE, MMM d")}`}
                        aria-pressed={done}
                        className={cn(
                          "flex size-9 items-center justify-center rounded-full border text-xs transition-colors",
                          done
                            ? colors.filled
                            : "border-border text-muted-foreground hover:bg-accent",
                          isToday && !done && "ring-2 ring-primary ring-offset-2 ring-offset-background",
                          isToday && done && "ring-2 ring-primary ring-offset-2 ring-offset-background"
                        )}
                      >
                        {done ? <Check className="size-4" /> : format(day, "d")}
                      </button>
                      <span className={cn("text-[10px]", isToday ? "font-semibold" : "text-muted-foreground")}>
                        {format(day, "EEEEE")}
                      </span>
                    </div>
                  )
                })}
              </div>

              {/* 5-week heatmap from the 35 days of logs already loaded.
                  Read-only history; toggling stays on the 7-day strip. */}
              <div aria-label={`${habit.name}: last 5 weeks`}>
                <div className="grid grid-cols-7 gap-1">
                  {last35.map(day => {
                    const key  = toDateString(day)
                    const done = dates.has(key)
                    return (
                      <span
                        key={key}
                        title={`${format(day, "EEEE, MMM d")}${done ? " — done" : ""}`}
                        className={cn(
                          "size-3 rounded-[3px]",
                          done ? colors.heat : "bg-muted",
                          key === today && "ring-1 ring-primary ring-offset-1 ring-offset-card"
                        )}
                      />
                    )
                  })}
                </div>
                <p className="mt-1.5 text-[10px] text-muted-foreground">Last 5 weeks</p>
              </div>
              </div>
            </div>
          )
        })
      )}

      {/* Add / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit habit" : "Add habit"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="habit-name">Name</Label>
              <Input
                id="habit-name"
                placeholder="e.g. Read 20 minutes"
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleSave() }}
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex items-center gap-2">
                {/* A habit saved with a pre-GĐ5 color (emerald/sky) keeps it
                    as a selectable swatch here so editing never silently
                    recolors it; new habits only see the current palette. */}
                {(HABIT_COLOR_KEYS.includes(color) ? HABIT_COLOR_KEYS : [color, ...HABIT_COLOR_KEYS]).map(key => (
                  <button
                    key={key}
                    type="button"
                    aria-label={habitColor(key).label}
                    onClick={() => setColor(key)}
                    className={cn(
                      "size-7 rounded-full transition-transform",
                      habitColor(key).swatch,
                      color === key && "ring-2 ring-primary ring-offset-2 ring-offset-background scale-110"
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !name.trim()}>
              {saving ? "Saving..." : editing ? "Save changes" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleting} onOpenChange={open => { if (!open) setDeleting(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete habit?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete “{deleting?.name}” and its entire check-in history. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className={buttonVariants({ variant: "destructive" })} onClick={handleDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
