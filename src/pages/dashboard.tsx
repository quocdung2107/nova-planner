import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router"
import { openUrl } from "@tauri-apps/plugin-opener"
import { Plus, NotebookPen, Link as LinkIcon, ClipboardList, ListTodo, Flame, TriangleAlert, ArrowRight, CalendarClock } from "lucide-react"

import { Button } from "#components/ui/button"
import { Badge } from "#components/ui/badge"
import { cn } from "#lib/utils"

import { useTodosStore } from "#store/todos"
import { useNotesStore } from "#store/notes"
import { useLinksStore } from "#store/links"
import { useWorkLogsStore } from "#store/work-logs"
import { useProjectsStore } from "#store/projects"
import { noteDisplayTitle } from "#lib/types/note"
import { getProjectCompletion } from "#lib/project-progress"
import type { TodoPriority } from "#lib/types/todo"
import { createTodo } from "#lib/todos"
import { TodoDialog, type TodoFormValues } from "#components/todos/todo-dialog"
import { Skeleton } from "#components/ui/skeleton"
import { getProfile } from "#lib/profile"
import { PRIORITY_STYLES } from "#lib/priority"
import { formatDate } from "#lib/format-date"

// ── Helpers ───────────────────────────────────────────────────────────────────

function pad(n: number) { return String(n).padStart(2, "0") }

function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function relativeDate(iso: string): string {
  const then  = new Date(iso).getTime()
  const diff  = Date.now() - then
  const mins  = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  if (mins  < 1)  return "Just now"
  if (mins  < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1)
  const d = new Date(iso)
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday"
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return formatDate(d, sameYear
    ? { month: "short", day: "numeric" }
    : { month: "short", day: "numeric", year: "numeric" })
}

function startOfWeek(): Date {
  const d = new Date(); d.setHours(0, 0, 0, 0)
  const day = d.getDay() === 0 ? 6 : d.getDay() - 1   // Mon = 0
  d.setDate(d.getDate() - day)
  return d
}

function domainOf(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, "") } catch { return url }
}

function greeting(): string {
  const h = new Date().getHours()
  if (h < 5)  return "Working late"
  if (h < 12) return "Good morning"
  if (h < 18) return "Good afternoon"
  return "Good evening"
}

// ── Building blocks ────────────────────────────────────────────────────────────

function SectionHead({ title, to }: { title: string; to?: string }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
      {to && (
        <Link to={to} className="group inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-accent-ink transition-colors">
          View all
          <ArrowRight className="size-3.5 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-center rounded-xl border border-dashed p-6">
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const navigate = useNavigate()
  const todos    = useTodosStore(s => s.todos)
  const notes    = useNotesStore(s => s.notes)
  const links    = useLinksStore(s => s.links)
  const logs     = useWorkLogsStore(s => s.logs)
  const projects = useProjectsStore(s => s.projects)
  const progress = useProjectsStore(s => s.progress)

  const loading = useTodosStore(s => s.loading) || useNotesStore(s => s.loading) ||
    useLinksStore(s => s.loading) || useWorkLogsStore(s => s.loading) ||
    useProjectsStore(s => s.loading)
  const loadErrors = [
    useTodosStore(s => s.error), useNotesStore(s => s.error),
    useLinksStore(s => s.error), useWorkLogsStore(s => s.error),
    useProjectsStore(s => s.error),
  ].filter((e): e is string => e !== null)

  const [firstName, setFirstName] = useState<string | null>(null)

  const [quickAddOpen, setQuickAddOpen] = useState(false)

  function loadAll() {
    useTodosStore.getState().loadTodos()
    useNotesStore.getState().loadNotes()
    useLinksStore.getState().loadLinks()
    useWorkLogsStore.getState().loadWorkLogs()
    useProjectsStore.getState().loadProjects()
  }

  useEffect(() => {
    loadAll()
    getProfile().then(p => setFirstName(p?.name.trim().split(" ")[0] ?? null)).catch(() => {})
  }, [])

  const today = formatDate(new Date(), { weekday: "long", month: "long", day: "numeric" })
  const iso = todayISO()

  const counts = useMemo(() => ({
    todo:       todos.filter(t => t.status === "todo").length,
    inProgress: todos.filter(t => t.status === "in_progress").length,
    completed:  todos.filter(t => t.status === "completed").length,
  }), [todos])

  async function handleQuickAdd(values: TodoFormValues) {
    const priority = values.priority === "none" ? null : values.priority as TodoPriority
    const created = await createTodo({
      title:       values.title,
      description: values.description?.trim() || null,
      priority,
      due_date:    values.due_date?.trim() || null,
      status:      values.status ?? "todo",
      position:    counts.todo,
    })
    useTodosStore.getState().addTodo(created)
  }

  const inProgress = useMemo(() => todos.filter(t => t.status === "in_progress"), [todos])

  const overdue = useMemo(() =>
    todos.filter(t => t.status !== "completed" && t.due_date && t.due_date < iso), [todos, iso])
  const dueToday = useMemo(() =>
    todos.filter(t => t.status !== "completed" && t.due_date === iso), [todos, iso])

  const focus = useMemo(() =>
    [...overdue, ...dueToday]
      .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""))
      .slice(0, 6),
    [overdue, dueToday])

  const thisWeekCount = useMemo(() => {
    const start = startOfWeek().getTime()
    return logs.filter(l => new Date(l.start_date + "T00:00:00").getTime() >= start).length
  }, [logs])

  const activity = useMemo(() => {
    type Item = { id: string; kind: "note" | "link" | "work"; title: string; meta: string; date: string; url?: string }
    const items: Item[] = [
      ...notes.map(n => ({ id: n.id, kind: "note" as const, title: noteDisplayTitle(n), meta: "Note",     date: n.updated_at })),
      ...links.map(l => ({ id: l.id, kind: "link" as const, title: l.title,             meta: domainOf(l.url), date: l.created_at, url: l.url })),
      ...logs.map(w  => ({ id: w.id, kind: "work" as const, title: w.title,             meta: "Work log",  date: w.start_date + "T12:00:00" })),
    ]
    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 7)
  }, [notes, links, logs])

  const activityIcon = { note: NotebookPen, link: LinkIcon, work: ClipboardList }

  function openActivity(item: (typeof activity)[number]) {
    if (item.kind === "note") {
      useNotesStore.getState().selectNote(item.id)
      navigate("/notes")
    } else if (item.kind === "link" && item.url) {
      openUrl(item.url).catch(console.error)
    } else {
      navigate("/work-log")
    }
  }

  // "Due today" replaces the old "In Progress" stat, which duplicated the
  // In Progress section below (audit T3/GĐ6).
  const stats = [
    { label: "Due today",        value: dueToday.length, icon: CalendarClock, to: "/todo" },
    { label: "Notes",            value: notes.length,    icon: NotebookPen,   to: "/notes" },
    { label: "Links",            value: links.length,    icon: LinkIcon,      to: "/links" },
    { label: "Logged this week", value: thisWeekCount,   icon: ClipboardList, to: "/work-log" },
  ]

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold leading-tight tracking-tight">{greeting()}{firstName ? `, ${firstName}` : ""}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {today}
            {overdue.length > 0 && <span className="text-destructive"> · {overdue.length} overdue</span>}
            {dueToday.length > 0 && <span> · {dueToday.length} due today</span>}
          </p>
        </div>
        <Button onClick={() => setQuickAddOpen(true)}>
          <Plus className="size-4" />
          Quick add
        </Button>
      </div>

      <TodoDialog
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        defaultStatus="todo"
        onSave={handleQuickAdd}
      />

      {loadErrors.length > 0 && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
          <TriangleAlert className="size-4 shrink-0 text-destructive" />
          <p className="flex-1 text-sm">{loadErrors[0]}</p>
          <Button variant="outline" size="sm" onClick={loadAll}>Try again</Button>
        </div>
      )}

      {loading && todos.length === 0 && notes.length === 0 && projects.length === 0 ? (
        <div className="space-y-3" aria-label="Loading your dashboard">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-[76px] rounded-xl" />)}
          </div>
          <Skeleton className="h-40 rounded-xl" />
        </div>
      ) : !loading && loadErrors.length === 0 &&
          todos.length === 0 && notes.length === 0 && links.length === 0 &&
          logs.length === 0 && projects.length === 0 ? (
        <div className="rounded-xl border bg-card p-6 shadow-xs sm:p-8">
          <h2 className="text-lg font-semibold tracking-tight">Get started</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your planner is empty — pick a first step. Everything you add stays on this device.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <button
              onClick={() => setQuickAddOpen(true)}
              className="flex flex-col items-start gap-2 rounded-lg border bg-background p-4 text-left transition-colors hover:border-primary/40 hover:bg-accent/50"
            >
              <ListTodo className="size-5 text-accent-ink" />
              <span className="text-sm font-medium">Create your first task</span>
              <span className="text-xs text-muted-foreground">Capture what's on your mind</span>
            </button>
            <Link
              to="/habits"
              className="flex flex-col items-start gap-2 rounded-lg border bg-background p-4 transition-colors hover:border-primary/40 hover:bg-accent/50"
            >
              <Flame className="size-5 text-accent-ink" />
              <span className="text-sm font-medium">Add a habit</span>
              <span className="text-xs text-muted-foreground">Build a streak, one day at a time</span>
            </Link>
            <Link
              to="/notes"
              className="flex flex-col items-start gap-2 rounded-lg border bg-background p-4 transition-colors hover:border-primary/40 hover:bg-accent/50"
            >
              <NotebookPen className="size-5 text-accent-ink" />
              <span className="text-sm font-medium">Write a note</span>
              <span className="text-xs text-muted-foreground">Ideas, lists, anything</span>
            </Link>
          </div>
        </div>
      ) : (
      <>
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map(stat => (
          <Link
            key={stat.label}
            to={stat.to}
            className="rounded-xl border bg-card shadow-xs p-4 transition-colors hover:bg-accent/50"
          >
            <div className="flex items-start justify-between">
              <p className="text-2xl font-semibold tabular-nums leading-none">{stat.value}</p>
              <stat.icon className="size-4 text-accent-ink" aria-hidden />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">{stat.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        {/* Left: focus */}
        <div className="space-y-6">
          <div>
            <SectionHead title="Today & Overdue" to="/todo" />
            <div className="mt-3 space-y-2">
              {focus.length === 0 ? (
                <EmptyState text="Nothing due — you're all caught up" />
              ) : focus.map(t => {
                const od = t.due_date! < iso
                return (
                  <Link key={t.id} to={`/todo?task=${encodeURIComponent(t.id)}`} className="flex items-center gap-3 rounded-xl border bg-card shadow-xs p-3 transition-colors hover:bg-accent/50">
                    <span className={cn("size-2 rounded-full shrink-0", od ? "bg-destructive" : "bg-sky-500")} />
                    <span className="flex-1 text-sm truncate">{t.title}</span>
                    {t.priority && (
                      <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0 h-4", PRIORITY_STYLES[t.priority].badge)}>
                        {PRIORITY_STYLES[t.priority].label}
                      </Badge>
                    )}
                    <span className={cn("text-xs whitespace-nowrap", od ? "text-destructive font-medium" : "text-muted-foreground")}>
                      {od ? "Overdue" : "Today"}
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>

          <div>
            <SectionHead title="Active Projects" to="/projects" />
            <div className="mt-3 space-y-2">
              {projects.length === 0 ? (
                <EmptyState text="No projects yet" />
              ) : projects.map(project => {
                const { pct, isDone, detail } = getProjectCompletion(project, progress[project.id])
                return (
                  <Link
                    key={project.id}
                    to="/projects"
                    onClick={() => void useProjectsStore.getState().selectProject(project.id)}
                    className={cn("block rounded-xl border bg-card shadow-xs p-3 transition-colors hover:bg-accent/50", isDone && "opacity-60")}
                  >
                    <div className="flex items-baseline justify-between text-sm mb-2">
                      <span className="font-medium flex items-center gap-2">
                        {project.name}
                        {isDone && <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">Done</Badge>}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {detail} · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-accent-ink rounded-full transition-[width] duration-200 ease-out" style={{ width: `${pct}%` }} />
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right: rail */}
        <div className="space-y-6">
          <div>
            <SectionHead title="In Progress" to="/todo" />
            <div className="mt-3 space-y-2">
              {inProgress.length === 0 ? (
                <EmptyState text="Nothing in progress right now" />
              ) : inProgress.slice(0, 6).map(todo => (
                <Link key={todo.id} to={`/todo?task=${encodeURIComponent(todo.id)}`} className="flex items-center gap-2.5 rounded-xl border bg-card shadow-xs p-3 transition-colors hover:bg-accent/50">
                  <span className="size-2 rounded-full bg-accent-ink shrink-0" />
                  <span className="text-sm truncate">{todo.title}</span>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <SectionHead title="Recent Activity" />
            <div className="mt-3 space-y-2">
              {activity.length === 0 ? (
                <EmptyState text="No activity yet" />
              ) : activity.map(item => {
                const Icon = activityIcon[item.kind]
                return (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    onClick={() => openActivity(item)}
                    className="flex w-full items-center gap-3 rounded-xl border bg-card shadow-xs p-3 text-left transition-colors hover:bg-accent/50"
                  >
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-muted">
                      <Icon className="size-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{item.meta} · {relativeDate(item.date)}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  )
}
