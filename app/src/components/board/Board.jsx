import { DndContext, DragOverlay, closestCorners } from "@dnd-kit/core";
import Column from "./Column";
import TaskCard from "./TaskCard";
import { COLUMNS } from "../../constants/columns";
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
}) {
  const { sensors, columns, taskMap, activeTask, activeStatus, accessibility, handlers } = useBoardDnd(tasks, onMove);

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} accessibility={accessibility} {...handlers}>
      <div className="mt-6 -mx-6 flex items-start gap-3 overflow-x-auto px-6 pb-4 sm:-mx-10 sm:px-10 lg:-mx-16 lg:px-16 xl:-mx-24 xl:px-24">
        {COLUMNS.map((column) => (
          <Column
            key={column.id}
            column={column}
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
      </div>

      <DragOverlay dropAnimation={DROP_ANIMATION}>
        {activeTask ? <TaskCard task={activeTask} subtasks={subtasksByParent?.get(activeTask.id)} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
