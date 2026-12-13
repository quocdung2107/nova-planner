import { useEffect, useState } from "react"
import { useNavigate } from "react-router"
import {
  ClipboardList,
  Flame,
  FolderKanban,
  Link,
  ListTodo,
  NotebookPen,
  Plus,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "#components/ui/command"
import { NAV_ITEMS } from "#lib/nav"
import { createTodo, searchTodos } from "#lib/todos"
import { searchNotes } from "#lib/notes"
import { getProjects } from "#lib/projects"
import { noteDisplayTitle, type Note } from "#lib/types/note"
import type { Project } from "#lib/types/project"
import type { Todo } from "#lib/types/todo"
import { useCommandPaletteStore } from "#store/command-palette"
import { useNotesStore } from "#store/notes"
import { useProjectsStore } from "#store/projects"
import { useTodosStore } from "#store/todos"

interface CreateCommand {
  label: string
  icon: LucideIcon
  /** Extra words the query can match ("habit" finds "New habit"). */
  keywords: string
  run: (navigate: ReturnType<typeof useNavigate>) => void | Promise<void>
}

/**
 * Quick-create for every module. Dialog-based modules are opened via the
 * `?new=1` query param the target view consumes (and clears) on mount;
 * a note is created directly in its store, which also selects it.
 */
const CREATE_COMMANDS: CreateCommand[] = [
  { label: "New task",        icon: ListTodo,      keywords: "task todo add create",       run: nav => nav("/todo?new=1") },
  { label: "New note",        icon: NotebookPen,   keywords: "note write add create",      run: async nav => { await useNotesStore.getState().createNote(); nav("/notes") } },
  { label: "New project",     icon: FolderKanban,  keywords: "project plan add create",    run: nav => nav("/projects?new=1") },
  { label: "New habit",       icon: Flame,         keywords: "habit streak add create",    run: nav => nav("/habits?new=1") },
  { label: "Save link",       icon: Link,          keywords: "link url bookmark save add", run: nav => nav("/links?new=1") },
  { label: "New work log entry", icon: ClipboardList, keywords: "work log entry add create", run: nav => nav("/work-log?new=1") },
]

export function CommandPalette() {
  const open    = useCommandPaletteStore(s => s.open)
  const setOpen = useCommandPaletteStore(s => s.setOpen)
  const toggle  = useCommandPaletteStore(s => s.toggle)
  const navigate = useNavigate()

  const [query, setQuery]       = useState("")
  const [tasks, setTasks]       = useState<Todo[]>([])
  const [notes, setNotes]       = useState<Note[]>([])
  const [projects, setProjects] = useState<Project[]>([])

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        toggle()
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [toggle])

  // Reset the query each time the palette closes
  useEffect(() => {
    if (!open) {
      setQuery("")
      setTasks([])
      setNotes([])
      setProjects([])
    }
  }, [open ])

  // Debounced search across tasks, notes and projects
  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setTasks([])
      setNotes([])
      setProjects([])
      return
    }
    const handle = setTimeout(async () => {
      const [t, n, p] = await Promise.all([
        searchTodos(q).catch(() => [] as Todo[]),
        searchNotes(q).catch(() => [] as Note[]),
        getProjects()
          .then(all => all.filter(pr => pr.name.toLowerCase().includes(q.toLowerCase())))
          .catch(() => [] as Project[]),
      ])
      setTasks(t.slice(0, 6))
      setNotes(n.slice(0, 6))
      setProjects(p.slice(0, 6))
    }, 150)
    return () => clearTimeout(handle)
  }, [query])

  function go(to: string) {
    setOpen(false)
    navigate(to)
  }

  // Open the exact item, not just its list page: tasks via the ?task=
  // param the board consumes, notes/projects via their selection stores.
  function openTask(task: Todo) {
    go(`/todo?task=${encodeURIComponent(task.id)}`)
  }

  function openNote(note: Note) {
    useNotesStore.getState().selectNote(note.id)
    go("/notes")
  }

  function openProject(project: Project) {
    void useProjectsStore.getState().loadProjects()
    void useProjectsStore.getState().selectProject(project.id)
    go("/projects")
  }

  async function runCreate(command: CreateCommand) {
    setOpen(false)
    await command.run(navigate)
  }

  async function handleCreateTask() {
    const title = query.trim()
    if (!title) return
    try {
      const created = await createTodo({ title })
      useTodosStore.getState().addTodo(created)
      toast.success("Task created")
      setOpen(false)
    } catch (err) {
      console.error("Failed to create task from command palette:", err)
      toast.error("Failed to create task")
    }
  }

  const trimmed = query.trim()
  const q = trimmed.toLowerCase()
  // Navigation stays available while typing, filtered by the query.
  const navMatches = NAV_ITEMS.filter(item => item.title.toLowerCase().includes(q))
  const createMatches = CREATE_COMMANDS.filter(
    c => c.label.toLowerCase().includes(q) || c.keywords.includes(q)
  )
  const hasResults = tasks.length > 0 || notes.length > 0 || projects.length > 0
  const noMatches = !!trimmed && !hasResults && navMatches.length === 0 && createMatches.length === 0

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Search"
      description="Search tasks, notes and projects, jump to a module, or create something new."
      shouldFilter={false}
    >
      <CommandInput
        placeholder="Search, jump to, or type to create a task..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {noMatches && (
          <p className="px-3 pt-4 pb-1 text-center text-sm text-muted-foreground">
            No matches for “{trimmed}” — create it as a task instead:
          </p>
        )}

        {navMatches.length > 0 && (
          <CommandGroup heading="Go to">
            {navMatches.map(item => (
              <CommandItem key={item.to} value={`go ${item.title}`} onSelect={() => go(item.to)}>
                <item.icon />
                <span>{item.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {tasks.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Tasks">
              {tasks.map(t => (
                <CommandItem key={t.id} value={`task ${t.title}`} onSelect={() => openTask(t)}>
                  <ListTodo />
                  <span className="truncate">{t.title}</span>
                  {t.status === "completed" && (
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">Done</span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {notes.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Notes">
              {notes.map(n => (
                <CommandItem key={n.id} value={`note ${noteDisplayTitle(n)}`} onSelect={() => openNote(n)}>
                  <NotebookPen />
                  <span className="truncate">{noteDisplayTitle(n)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {projects.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Projects">
              {projects.map(p => (
                <CommandItem key={p.id} value={`project ${p.name}`} onSelect={() => openProject(p)}>
                  <FolderKanban />
                  <span className="truncate">{p.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {(createMatches.length > 0 || trimmed) && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Create">
              {trimmed && (
                <CommandItem value={`create-task ${trimmed}`} onSelect={handleCreateTask}>
                  <Plus />
                  <span className="truncate">Create task: “{trimmed}”</span>
                </CommandItem>
              )}
              {createMatches.map(command => (
                <CommandItem
                  key={command.label}
                  value={`create ${command.label}`}
                  onSelect={() => void runCreate(command)}
                >
                  <command.icon />
                  <span>{command.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
      <div className="flex items-center gap-4 border-t px-3 py-2 text-xs text-muted-foreground">
        <span><kbd className="font-mono">↑↓</kbd> Navigate</span>
        <span><kbd className="font-mono">Enter</kbd> Open</span>
        <span><kbd className="font-mono">Esc</kbd> Close</span>
      </div>
    </CommandDialog>
  )
}
