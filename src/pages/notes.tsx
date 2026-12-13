import { FileText } from "lucide-react"
import { NoteList } from "#components/notes/note-list"
import { NoteEditor } from "#components/notes/note-editor"
import { PageHeader } from "#components/page-header"
import { useNotesStore } from "#store/notes"

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
      <FileText className="size-10 opacity-20" />
      <div className="text-center space-y-1">
        <p className="text-sm font-medium">No note selected</p>
        <p className="text-xs opacity-70">Pick a note from the list or create a new one</p>
      </div>
    </div>
  )
}

export default function NotesPage() {
  const selectedId = useNotesStore(s => s.selectedId)
  return (
    <div className="flex h-[calc(100%+2rem)] flex-col -m-4 sm:h-[calc(100%+3rem)] sm:-m-6">
      <PageHeader
        title="Notes"
        description="Capture ideas and keep them close."
        className="px-4 pt-5 pb-4 sm:px-6"
      />
      <div className="flex flex-1 min-h-0 border-t">
        <NoteList />
        <div className="flex-1 min-w-0">
          {selectedId ? <NoteEditor noteId={selectedId} /> : <EmptyState />}
        </div>
      </div>
    </div>
  )
}
