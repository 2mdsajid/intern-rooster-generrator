// app/admin/components/EditablePriorityList.tsx
'use client';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

// Sub-component for each item in the list
function SortableItem({ id }: { id: string }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="inline-flex min-w-48 items-center rounded-md border bg-white px-3 py-2 shadow-sm touch-manipulation">
      <div
        {...listeners}
        {...attributes}
        className="cursor-grab select-none p-1 text-slate-500 hover:text-slate-700 active:cursor-grabbing touch-manipulation"
        style={{ touchAction: 'none' }}
      >
        <GripVertical size={20} />
      </div>
      <span className="ml-2 select-none whitespace-nowrap text-slate-800">{id}</span>
    </div>
  );
}

// Main component for the editable list
interface EditablePriorityListProps {
  items: string[];
  setItems: (items: string[]) => void;
}

export default function EditablePriorityList({ items, setItems }: EditablePriorityListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 5,
      },
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = items.indexOf(active.id as string);
      const newIndex = items.indexOf(over.id as string);
      setItems(arrayMove(items, oldIndex, newIndex));
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items} strategy={rectSortingStrategy}>
        <div className="flex flex-wrap items-start gap-2">
          {items.map(item => <SortableItem key={item} id={item} />)}
        </div>
      </SortableContext>
    </DndContext>
  );
}
