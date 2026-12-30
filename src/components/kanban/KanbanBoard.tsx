import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar as CalendarIcon, Flag } from 'lucide-react'
import { formatDueDateInfo } from '@lib/taskUtils'
import { useUIStore } from '@stores/ui.store'
import type { Priority, Task } from '@/types'

interface KanbanBoardProps {
  tasks: Task[]
}

const COLUMNS: { id: string; title: string; accent: string }[] = [
  { id: 'todo',        title: 'To Do',       accent: '#4772FA' },
  { id: 'in_progress', title: 'In Progress', accent: '#FF9500' },
  { id: 'done',        title: 'Done',        accent: '#34C759' },
]

const PRIORITY_COLOURS: Record<Priority, string> = {
  none:   'text-[var(--color-text-secondary)]',
  low:    'text-[var(--color-priority-low)]',
  medium: 'text-[var(--color-priority-medium)]',
  high:   'text-[var(--color-priority-high)]',
}

/**
 * Drag-and-drop Kanban board using @dnd-kit/core.
 */
export function KanbanBoard({ tasks }: KanbanBoardProps) {
  const queryClient = useQueryClient()
  const activeListId = useUIStore((state) => state.activeListId)

  const { data: completedTasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', 'smart', 'completed'],
    queryFn: () => window.api.tasks.getBySmartList('completed'),
  })

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  )

  const moveColumn = useMutation({
    mutationFn: ({ taskId, column }: { taskId: number; column: string }) =>
      window.api.tasks.updateKanbanColumn(taskId, column),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['lists'] })
      window.api.widgets.notifyTasksChanged()
    },
  })

  const doneCompleted = completedTasks.filter(
    (t) =>
      t.kanbanColumn === 'done' &&
      (activeListId === null || t.listId === activeListId)
  )

  const allBoardTasks = [
    ...tasks,
    ...doneCompleted.filter((ct) => !tasks.some((t) => t.id === ct.id)),
  ]

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over) return

    const taskId = Number(active.id)
    const targetColumn = String(over.id)
    const task = allBoardTasks.find((t) => t.id === taskId)
    if (!task || task.kanbanColumn === targetColumn) return

    moveColumn.mutate({ taskId, column: targetColumn })
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 h-full py-3">
        {COLUMNS.map((col) => {
          const colTasks = allBoardTasks.filter(
            (t) => (t.kanbanColumn || 'todo') === col.id
          )
          return (
            <KanbanColumn
              key={col.id}
              id={col.id}
              title={col.title}
              accent={col.accent}
              tasks={colTasks}
            />
          )
        })}
      </div>
    </DndContext>
  )
}

interface KanbanColumnProps {
  id: string
  title: string
  accent: string
  tasks: Task[]
}

function KanbanColumn({ id, title, accent, tasks }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id })

  return (
    <div
      ref={setNodeRef}
      className={`
        flex flex-col rounded-2xl p-3 min-w-0
        bg-[var(--color-bg-input)] border transition-colors
        ${isOver ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]' : 'border-[var(--color-border)]'}
      `}
    >
      <div className="flex items-center justify-between gap-2 mb-3 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: accent }} />
          <h2 className="text-[13px] font-semibold text-[var(--color-text-primary)] truncate">
            {title}
          </h2>
        </div>
        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full shrink-0 bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)]">
          {tasks.length}
        </span>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto">
        {tasks.map((task) => (
          <KanbanCard key={task.id} task={task} />
        ))}
        {tasks.length === 0 && (
          <p className="text-[12px] text-[var(--color-text-secondary)] text-center py-8 italic">
            Drop tasks here
          </p>
        )}
      </div>
    </div>
  )
}

function KanbanCard({ task }: { task: Task }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
  })
  const setSelectedTask = useUIStore((state) => state.setSelectedTask)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId)

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined

  const dueInfo = task.dueDate ? formatDueDateInfo(task.dueDate, task.completed) : null

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => setSelectedTask(task.id)}
      className={`
        p-3 rounded-lg bg-[var(--color-bg-surface)] border cursor-grab active:cursor-grabbing
        transition-shadow select-none
        ${isDragging ? 'opacity-60 shadow-lg' : 'hover:shadow-sm'}
        ${selectedTaskId === task.id ? 'border-[var(--color-primary)]' : 'border-[var(--color-border)]'}
      `}
    >
      <p
        className={`text-[13.5px] font-medium mb-2 ${
          task.completed
            ? 'line-through text-[var(--color-text-secondary)]'
            : 'text-[var(--color-text-primary)]'
        }`}
      >
        {task.title}
      </p>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 flex-wrap">
          {task.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-[var(--color-primary-light)] text-[var(--color-primary)]"
            >
              #{tag}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {task.priority !== 'none' && (
            <Flag size={12} className={PRIORITY_COLOURS[task.priority]} fill="currentColor" />
          )}
          {dueInfo && (
            <span
              className={`flex items-center gap-1 text-[11px] font-medium ${
                dueInfo.status === 'overdue'
                  ? 'text-[var(--color-overdue)]'
                  : dueInfo.status === 'today'
                  ? 'text-[var(--color-due-today)]'
                  : 'text-[var(--color-text-secondary)]'
              }`}
            >
              <CalendarIcon size={10} />
              {dueInfo.label}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
