import { useEffect, useMemo, useState } from "react"
import {
  addDays,
  addMonths,
  format,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns"
import { ChevronDown, ChevronLeft, ChevronRight, Plus } from "lucide-react"

import { Button } from "#components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#components/ui/dropdown-menu"
import { IconButton } from "#components/icon-button"
import { PageHeader } from "#components/page-header"
import { Skeleton } from "#components/ui/skeleton"
import { cn } from "#lib/utils"
import { PRIORITY_STYLES } from "#lib/priority"
import { createTodo, updateTodo } from "#lib/todos"
import type { Todo } from "#lib/types/todo"
import { useTodosStore } from "#store/todos"
import { TodoDialog, type TodoFormValues } from "#components/todos/todo-dialog"

const MAX_CHIPS = 3

/**
 * First day of the week from the user's locale (audit Q6): Intl.Locale
 * weekInfo where available (firstDay 1=Mon … 7=Sun), Monday fallback.
 * Display language stays fixed en-US (see #lib/format-date); week start is
 * a layout convention, so it follows the user — e.g. Sunday for en-US.
 * Returns a date-fns weekStartsOn value (0=Sun … 6=Sat).
 */
function localeWeekStartsOn(): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  try {
    const locale = new Intl.Locale(navigator.language) as Intl.Locale & {
      weekInfo?: { firstDay: number }
      getWeekInfo?: () => { firstDay: number }
    }
    const firstDay = locale.getWeekInfo?.().firstDay ?? locale.weekInfo?.firstDay
    if (firstDay && firstDay >= 1 && firstDay <= 7) {
      return (firstDay % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6
    }
  } catch { /* fall through to Monday */ }
  return 1
}

const STATUS_LABEL: Record<Todo["status"], string> = {
  todo:        "To do",
  in_progress: "In Progress",
  completed:   "Completed",
}

function dateKey(d: Date): string {
  return format(d, "yyyy-MM-dd")
}

export function CalendarView() {
  const todos   = useTodosStore(s => s.todos)
  const loading = useTodosStore(s => s.loading)
  const { loadTodos, addTodo, patchTodo } = useTodosStore.getState()

  const todayStr = dateKey(new Date())
  const [cursor, setCursor]           = useState(() => startOfMonth(new Date()))
  const [selected, setSelected]       = useState<string>(todayStr)
  const [dialogOpen, setDialogOpen]   = useState(false)
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)

  useEffect(() => { loadTodos() }, [loadTodos])

  const [weekStartsOn] = useState(localeWeekStartsOn)
  const weekdays = useMemo(() => {
    // 2024-01-07 was a Sunday; offset from it by weekStartsOn.
    const sunday = new Date(2024, 0, 7)
    return Array.from({ length: 7 }, (_, i) => format(addDays(sunday, weekStartsOn + i), "EEE"))
  }, [weekStartsOn])

  // ←/→ switch month, unless the user is typing or a dialog/menu is open.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return
      if (document.querySelector('[role="dialog"], [role="menu"], [role="listbox"]')) return
      e.preventDefault()
      setCursor(c => e.key === "ArrowLeft" ? subMonths(c, 1) : addMonths(c, 1))
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // 42 cells (6 rows) starting on the locale's first weekday of the week
  // containing the 1st.
  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(cursor), { weekStartsOn })
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  }, [cursor, weekStartsOn])

  const todosByDate = useMemo(() => {
    const map = new Map<string, Todo[]>()
    for (const t of todos) {
      if (!t.due_date) continue
      const list = map.get(t.due_date) ?? []
      list.push(t)
      map.set(t.due_date, list)
    }
    return map
  }, [todos])

  const selectedTodos = useMemo(
    () => [...(todosByDate.get(selected) ?? [])].sort(
      (a, b) => Number(a.status === "completed") - Number(b.status === "completed") || a.position - b.position
    ),
    [todosByDate, selected]
  )

  const overdueTodos = useMemo(
    () => todos
      .filter(t => t.due_date && t.due_date < todayStr && t.status !== "completed")
      .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1)),
    [todos, todayStr]
  )

  function openCreate() {
    setEditingTodo(null)
    setDialogOpen(true)
  }

  function openEdit(todo: Todo) {
    setEditingTodo(todo)
    setDialogOpen(true)
  }

  async function handleSave(values: TodoFormValues) {
    const priority = values.priority === "none" ? null : values.priority as Todo["priority"]
    const due_date = values.due_date?.trim() || null

    if (editingTodo) {
      const patch = {
        title:       values.title,
        description: values.description?.trim() || null,
        priority,
        due_date,
        status:      values.status,
      }
      await updateTodo(editingTodo.id, patch)
      patchTodo(editingTodo.id, patch)
    } else {
      const created = await createTodo({
        title:       values.title,
        description: values.description?.trim() || null,
        priority,
        due_date,
        status:      values.status ?? "todo",
        position:    todos.filter(t => t.status === (values.status ?? "todo")).length,
      })
      addTodo(created)
    }
  }

  function renderTaskRow(todo: Todo, showDate = false) {
    return (
      <button
        key={todo.id}
        type="button"
        onClick={() => openEdit(todo)}
        className="flex w-full items-center gap-2 rounded-xl border bg-card shadow-xs px-3 py-2 text-left transition-colors hover:bg-accent"
      >
        {todo.priority && (
          <span className={cn("size-2 shrink-0 rounded-full", PRIORITY_STYLES[todo.priority].dot)} />
        )}
        <span className={cn(
          "min-w-0 flex-1 truncate text-sm",
          todo.status === "completed" && "text-muted-foreground line-through"
        )}>
          {todo.title}
        </span>
        {showDate && todo.due_date && (
          <span className="shrink-0 text-xs font-medium text-red-500">
            {format(parseISO(todo.due_date), "MMM d")}
          </span>
        )}
        <span className="shrink-0 text-xs text-muted-foreground">{STATUS_LABEL[todo.status]}</span>
      </button>
    )
  }

  if (loading && todos.length === 0) {
    return (
      <div className="flex flex-col gap-6" aria-label="Loading your calendar">
        <PageHeader title="Calendar" description="Your tasks by due date — pick a day to see what's on." />
        <div className="flex flex-col gap-6 lg:flex-row">
          <div className="min-w-0 flex-1">
            <div className="mb-4 flex items-center gap-2">
              <Skeleton className="h-7 w-40" />
              <Skeleton className="ml-auto h-8 w-44" />
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-border">
              {Array.from({ length: 7 }, (_, i) => (
                <Skeleton key={`h${i}`} className="h-7 rounded-none" />
              ))}
              {Array.from({ length: 42 }, (_, i) => (
                <div key={i} className="min-h-16 bg-background p-1.5 sm:min-h-20 xl:min-h-24">
                  <Skeleton className="size-6 rounded-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="w-full shrink-0 space-y-3 lg:w-72 xl:w-80">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Calendar" description="Your tasks by due date — pick a day to see what's on." />
      <div className="flex flex-col gap-6 lg:flex-row">
      {/* ── Month grid ─────────────────────────────────────────── */}
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 gap-1 px-2 text-lg font-semibold" aria-label="Jump to month and year">
                {format(cursor, "MMMM yyyy")}
                <ChevronDown className="size-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64 p-3">
              <div className="mb-2 flex items-center justify-between">
                <Button variant="ghost" size="icon" className="size-7" aria-label="Previous year"
                  onClick={e => { e.preventDefault(); setCursor(c => addMonths(c, -12)) }}>
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="text-sm font-semibold">{format(cursor, "yyyy")}</span>
                <Button variant="ghost" size="icon" className="size-7" aria-label="Next year"
                  onClick={e => { e.preventDefault(); setCursor(c => addMonths(c, 12)) }}>
                  <ChevronRight className="size-4" />
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {Array.from({ length: 12 }, (_, m) => (
                  <DropdownMenuItem
                    key={m}
                    onSelect={() => setCursor(c => new Date(c.getFullYear(), m, 1))}
                    className={cn(
                      "justify-center text-sm",
                      m === cursor.getMonth() && "bg-accent font-semibold"
                    )}
                  >
                    {format(new Date(2024, m, 1), "MMM")}
                  </DropdownMenuItem>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setCursor(startOfMonth(new Date())); setSelected(dateKey(new Date())) }}
            >
              Today
            </Button>
            <IconButton label="Previous month" variant="outline" size="icon" className="size-8" onClick={() => setCursor(c => subMonths(c, 1))}>
              <ChevronLeft className="size-4" />
            </IconButton>
            <IconButton label="Next month" variant="outline" size="icon" className="size-8" onClick={() => setCursor(c => addMonths(c, 1))}>
              <ChevronRight className="size-4" />
            </IconButton>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-border">
          {weekdays.map(d => (
            <div key={d} className="bg-muted/50 px-2 py-1.5 text-center text-xs font-medium text-muted-foreground">
              {d}
            </div>
          ))}
          {days.map(day => {
            const key      = dateKey(day)
            const dayTodos = todosByDate.get(key) ?? []
            const inMonth  = isSameMonth(day, cursor)
            const isSel    = key === selected
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isSel}
                aria-label={`${format(day, "EEEE, MMMM d")}${dayTodos.length > 0 ? `, ${dayTodos.length} task${dayTodos.length === 1 ? "" : "s"} due` : ""}`}
                onClick={() => {
                  setSelected(key)
                  if (!inMonth) setCursor(startOfMonth(day))
                }}
                className={cn(
                  "flex min-h-16 flex-col gap-1 bg-background p-1.5 text-left align-top transition-colors hover:bg-accent/50 sm:min-h-20 xl:min-h-24",
                  !inMonth && "bg-muted/30",
                  isSel && "bg-accent/60 ring-2 ring-primary ring-inset"
                )}
              >
                <span className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-medium",
                  !inMonth && "text-muted-foreground",
                  isToday(day) && "bg-primary text-primary-foreground"
                )}>
                  {format(day, "d")}
                </span>
                <span className="flex w-full flex-col gap-0.5">
                  {dayTodos.slice(0, MAX_CHIPS).map(t => (
                    <span
                      key={t.id}
                      className={cn(
                        "flex items-center gap-1 truncate rounded-sm px-1 py-0.5 text-[11px] leading-tight",
                        t.priority ? PRIORITY_STYLES[t.priority].chip : "bg-muted",
                        t.status === "completed" && "text-muted-foreground line-through"
                      )}
                    >
                      {t.priority && <span className={cn("size-1.5 shrink-0 rounded-full", PRIORITY_STYLES[t.priority].dot)} />}
                      <span className="truncate">{t.title}</span>
                    </span>
                  ))}
                  {dayTodos.length > MAX_CHIPS && (
                    <span className="px-1 text-[11px] text-muted-foreground">
                      +{dayTodos.length - MAX_CHIPS} more
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Agenda panel ───────────────────────────────────────── */}
      <div className="w-full shrink-0 space-y-6 lg:w-72 xl:w-80">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <h3 className="font-semibold">
              {format(parseISO(selected), "EEEE, MMM d")}
            </h3>
            <Button size="sm" className="ml-auto h-8" onClick={openCreate}>
              <Plus className="size-3.5" />
              Add task
            </Button>
          </div>
          {selectedTodos.length === 0 ? (
            <p className="rounded-xl border border-dashed px-3 py-4 text-sm text-muted-foreground">
              No tasks due this day.
            </p>
          ) : (
            <div className="space-y-2">
              {selectedTodos.map(t => renderTaskRow(t))}
            </div>
          )}
        </div>

        {overdueTodos.length > 0 && (
          <div>
            <h3 className="mb-3 font-semibold text-red-500">
              Overdue · {overdueTodos.length}
            </h3>
            <div className="space-y-2">
              {overdueTodos.map(t => renderTaskRow(t, true))}
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit dialog */}
      <TodoDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        todo={editingTodo ?? undefined}
        defaultDueDate={selected}
        onSave={handleSave}
      />
      </div>
    </div>
  )
}
