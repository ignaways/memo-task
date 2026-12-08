import { DndContext, DragOverlay, closestCorners } from "@dnd-kit/core";
import Column from "./Column";
import TaskCard from "./TaskCard";
import AddGroupColumn from "./AddGroupColumn";
import useStatuses from "../../hooks/useStatuses";
import { DROP_ANIMATION } from "../../constants/dnd";
import useBoardDnd from "../../hooks/useBoardDnd";

export default function Board({
  tasks,
  subtasksByParent,
  taskTitles,
  selectedId,
  isFiltering,
  onOpen,
  onMove,
  onCreate,
  onDelete,
  onToggleChecklist,
  onAddGroup,
  onUpdateGroup,
  onDeleteGroup,
}) {
  const statuses = useStatuses();
  const { sensors, columns, taskMap, activeTask, activeStatus, accessibility, handlers } = useBoardDnd(tasks, onMove, statuses.columns, statuses.label);

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} accessibility={accessibility} {...handlers}>
      <div className="mt-6 -mx-6 flex items-start gap-3 overflow-x-auto px-6 pb-4 sm:-mx-10 sm:px-10 lg:-mx-16 lg:px-16 xl:-mx-24 xl:px-24">
        {statuses.columns.map((column) => (
          <Column
            key={column.id}
            column={column}
            title={statuses.label(column.id)}
            canDelete={statuses.columns.length > 1}
            onUpdateGroup={onUpdateGroup}
            onDeleteGroup={onDeleteGroup}
            taskIds={columns[column.id]}
            taskMap={taskMap}
            isHighlighted={activeStatus === column.id}
            isFiltering={isFiltering}
            subtasksByParent={subtasksByParent}
            taskTitles={taskTitles}
            selectedId={selectedId}
            onOpen={onOpen}
            onMove={onMove}
            onCreate={onCreate}
            onEdit={onOpen}
            onDelete={onDelete}
            onToggleChecklist={onToggleChecklist}
          />
        ))}
        {onAddGroup && (
          <>
            <div aria-hidden="true" className="mx-1 w-px shrink-0 self-stretch bg-stone-200" />
            <AddGroupColumn onAdd={onAddGroup} />
          </>
        )}
      </div>

      <DragOverlay dropAnimation={DROP_ANIMATION}>
        {activeTask ? <TaskCard task={activeTask} subtasks={subtasksByParent?.get(activeTask.id)} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
