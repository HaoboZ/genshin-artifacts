import {
	type Active,
	defaultDropAnimationSideEffects,
	DndContext,
	DragOverlay,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { type Dispatch, type ReactNode, useEffect, useMemo, useState } from 'react';

import reconcileItems from './reconcileItems';
import SortableItem from './sortableItem';

export default function Sortable<Item>({
	items,
	setItems,
	renderItem,
	dependencies = [],
}: {
	items: Item[];
	setItems: Dispatch<Item[]>;
	renderItem: (item: Item, containerProps, handleProps) => ReactNode;
	dependencies?: any[];
}) {
	const [list, setList] = useState(() => reconcileItems(items, []));
	const [active, setActive] = useState<Active>(null);

	const activeItem = useMemo(() => {
		if (!active) return null;
		return list.find(({ id }) => id === active?.id);
	}, [active, list]);

	useEffect(() => {
		setList((previous) => reconcileItems(items, previous));
	}, [items]);

	const container = useMemo(() => {
		return list.map(({ id, item }) => (
			<SortableItem key={id} id={id} item={item} renderItem={renderItem} />
		));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [list, renderItem, ...dependencies]);

	const sensors = useSensors(
		useSensor(PointerSensor, {
			activationConstraint: { distance: 6 },
		}),
		useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
	);

	return (
		<DndContext
			sensors={sensors}
			onDragStart={({ active }) => setActive(active)}
			onDragEnd={({ active, over }) => {
				setActive(null);
				if (!over || active.id === over.id) return;

				const activeIndex = list.findIndex(({ id }) => id === active.id);
				const overIndex = list.findIndex(({ id }) => id === over.id);
				if (activeIndex === -1 || overIndex === -1) return;
				const next = arrayMove(list, activeIndex, overIndex);
				setList(next);
				setItems(next.map(({ item }) => item));
			}}
			onDragCancel={() => setActive(null)}>
			<SortableContext items={list}>{container}</SortableContext>
			<DragOverlay
				dropAnimation={{
					sideEffects: defaultDropAnimationSideEffects({
						styles: { active: { opacity: '0.4' } },
					}),
				}}>
				{activeItem && renderItem(activeItem.item, {}, {})}
			</DragOverlay>
		</DndContext>
	);
}
