import { useRef } from "react"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Calendar, ClipboardList, GripVertical, MoreHorizontal, Pencil, Trash2 } from "lucide-react"

import { Badge } from "#components/ui/badge"
import { Button } from "#components/ui/button"
import { Card, CardContent } from "#components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/ui/tooltip"
import { cn } from "#lib/utils"
import type { Todo } from "#lib/types/todo"
import { PRIORITY_STYLES } from "#lib/priority"
import { formatDate } from "#lib/format-date"

function formatDueDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number)
  return formatDate(new Date(y, m - 1, d), { month: "short", day: "numeric" })
}

function isOverdue(dateStr: string, status: Todo["status"]) {
  if (status === "completed") return false
  const [y, m, d] = dateStr.split("-").map(Number)
  return new Date(y, m - 1, d) < new Date(new Date().setHours(0, 0, 0, 0))
}

interface TodoCardProps {
  todo: Todo
  onEdit: (todo: Todo) => void
  onDelete: (id: string) => void
  onAddWorkLog?: (todo: Todo) => void
  isOverlay?: boolean
}

export function TodoCard({ todo, onEdit, onDelete, onAddWorkLog, isOverlay }: TodoCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: todo.id,
    disabled: isOverlay,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  // Clicking the card body opens edit; a drag that ends on the card must
  // not. Remember where the pointer went down and ignore moved clicks.
  const pointerDownAt = useRef<{ x: number; y: number } | null>(null)

  return (
    <Card
      ref={setNodeRef}
      style={style}
      onPointerDownCapture={e => { pointerDownAt.current = { x: e.clientX, y: e.clientY } }}
      onClick={e => {
        if (isOverlay) return
        const start = pointerDownAt.current
        if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) return
        onEdit(todo)
      }}
      className={cn(
        "select-none py-0 gap-0 shadow-none",
        "transition-colors hover:bg-accent/50",
        !isOverlay && "cursor-pointer",
        isDragging && !isOverlay && "opacity-30",
        isOverlay && "rotate-2 shadow-lg cursor-grabbing",
      )}
    >
      <CardContent className="p-2.5 space-y-1.5 group">
        {/* Title row */}
        <div className="flex items-center gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={`Drag to reorder ${todo.title}`}
                onClick={e => e.stopPropagation()}
                className="shrink-0 cursor-grab touch-none text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 transition-opacity"
                {...listeners}
                {...attributes}
              >
                <GripVertical className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Drag to reorder</TooltipContent>
          </Tooltip>

          <button
            type="button"
            disabled={isOverlay}
            className="flex-1 text-left text-sm font-medium leading-snug line-clamp-2 cursor-pointer disabled:cursor-grabbing"
          >
            {todo.title}
          </button>

          {!isOverlay && (
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`More actions for ${todo.title}`}
                      onClick={e => e.stopPropagation()}
                      className="shrink-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 transition-opacity -mr-1"
                    >
                      <MoreHorizontal className="size-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>More actions</TooltipContent>
              </Tooltip>
              {/* Portal clicks still bubble through React to the card's
                  edit handler — stop them here (Delete must not reopen). */}
              <DropdownMenuContent align="end" onClick={e => e.stopPropagation()}>
                <DropdownMenuItem onSelect={() => onEdit(todo)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
                {todo.status === "completed" && onAddWorkLog && (
                  <DropdownMenuItem onSelect={() => onAddWorkLog(todo)}>
                    <ClipboardList />
                    Add as work log
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onSelect={() => onDelete(todo.id)}
                >
                  <Trash2 />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Description */}
        {todo.description && (
          <p className="pl-5 text-xs text-muted-foreground line-clamp-1">
            {todo.description}
          </p>
        )}

        {/* Badges */}
        {(todo.priority || todo.due_date) && (
          <div className="pl-5 flex items-center gap-1.5 flex-wrap">
            {todo.priority && (
              <Badge
                variant="outline"
                className={cn("text-[10px] px-1.5 py-0 h-4", PRIORITY_STYLES[todo.priority].badge)}
              >
                {PRIORITY_STYLES[todo.priority].label}
              </Badge>
            )}
            {todo.due_date && (
              <span
                className={cn(
                  "flex items-center gap-0.5 text-[10px]",
                  isOverdue(todo.due_date, todo.status)
                    ? "text-destructive font-medium"
                    : "text-muted-foreground"
                )}
              >
                <Calendar className="size-3" />
                {formatDueDate(todo.due_date)}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
