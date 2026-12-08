import { DndContext, DragOverlay, closestCorners } from "@dnd-kit/core";
import Column from "./Column";
import TaskCard from "./TaskCard";
import AddGroupColumn from "./AddGroupColumn";
import TopScrollArea from "./TopScrollArea";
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
      <TopScrollArea className="mt-6">
      <div className="flex w-max items-start gap-3 pb-4">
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
        {onAddGroup && <AddGroupColumn onAdd={onAddGroup} />}
      </div>
      </TopScrollArea>

      <DragOverlay dropAnimation={DROP_ANIMATION}>
        {activeTask ? <TaskCard task={activeTask} subtasks={subtasksByParent?.get(activeTask.id)} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
