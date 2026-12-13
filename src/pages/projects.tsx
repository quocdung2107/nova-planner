import { FolderKanban } from "lucide-react"
import { ProjectList } from "#components/projects/project-list"
import { GanttView } from "#components/projects/gantt-view"
import { PageHeader } from "#components/page-header"
import { useProjectsStore } from "#store/projects"

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
      <FolderKanban className="size-10 opacity-20" />
      <div className="text-center space-y-1">
        <p className="text-sm font-medium">No project selected</p>
        <p className="text-xs opacity-70">Select a project or create a new one</p>
      </div>
    </div>
  )
}

export default function ProjectsPage() {
  const selectedId = useProjectsStore(s => s.selectedId)
  const project    = useProjectsStore(s => s.projects.find(p => p.id === s.selectedId))

  return (
    <div className="flex h-[calc(100%+2rem)] flex-col -m-4 sm:h-[calc(100%+3rem)] sm:-m-6">
      <PageHeader
        title="Projects"
        description="Timelines and phases for bigger pieces of work."
        className="px-4 pt-5 pb-4 sm:px-6"
      />
      <div className="flex flex-1 min-h-0 border-t">
        <ProjectList />
        <div className="flex-1 min-w-0">
          {selectedId && project ? <GanttView project={project} /> : <EmptyState />}
        </div>
      </div>
    </div>
  )
}
