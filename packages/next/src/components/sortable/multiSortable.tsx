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
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { type Dispatch, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { mapValues } from 'remeda';

import reconcileItems from './reconcileItems';
import SortableContainer from './sortableContainer';

type SortableLists<Item> = Record<string, { id: string; item: Item }[]>;

function findContainer<Item>(lists: SortableLists<Item>, id: unknown): string | undefined {
	return Object.keys(lists).find((group) => lists[group].some((item) => item.id === id));
}

export default function MultiSortable<Item>({
	groups,
	setGroups,
	renderItems,
	renderItem,
	dependencies = [],
	children = (lists) => Object.values(lists),
}: {
	groups: Record<string, Item[]>;
	setGroups: Dispatch<Record<string, Item[]>>;
	renderItems: (items: ReactNode, ref, group: string) => ReactNode;
	renderItem: (item: Item, containerProps, handleProps) => ReactNode;
	dependencies?: any[];
	children?: (lists: Record<string, ReactNode>) => ReactNode;
}) {
	const [lists, setLists] = useState<SortableLists<Item>>(() =>
		mapValues(groups, (items) => reconcileItems(items, [])),
	);
	const [active, setActive] = useState<Active>(null);
	const initialLists = useRef(lists);
	const changedDuringDrag = useRef(false);

	const activeItem = useMemo(() => {
		if (!active) return null;
		for (const list of Object.values(lists))
			for (const item of list) if (item.id === active?.id) return item;
	}, [active, lists]);

	useEffect(() => {
		setLists((previous) =>
			mapValues(groups, (items, group) => reconcileItems(items, previous[group] ?? [])),
		);
	}, [groups]);

	const containers = useMemo(() => {
		return children(
			mapValues(lists, (list, group) => (
				<SortableContainer
					key={group}
					id={group}
					items={list}
					renderItems={renderItems}
					renderItem={renderItem}
				/>
			)),
		);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [lists, children, renderItems, renderItem, ...dependencies]);

	const sensors = useSensors(
		useSensor(PointerSensor, {
			activationConstraint: { distance: 6 },
		}),
		useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
	);

	return (
		<DndContext
			sensors={sensors}
			onDragStart={({ active }) => {
				initialLists.current = lists;
				changedDuringDrag.current = false;
				setActive(active);
			}}
			onDragOver={({ active, over }) => {
				if (!over) return;
				const source = findContainer(lists, active.id);
				const target =
					findContainer(lists, over.id) ??
					(typeof over.id === 'string' && over.id in lists ? over.id : undefined);
				if (!source || !target) return;

				const sourceItems = lists[source];
				const activeIndex = sourceItems.findIndex(({ id }) => id === active.id);
				if (activeIndex === -1) return;

				if (source === target) {
					if (!changedDuringDrag.current || active.id === over.id) return;
					const overIndex = sourceItems.findIndex(({ id }) => id === over.id);
					if (overIndex === -1 || overIndex === activeIndex) return;
					setLists({
						...lists,
						[source]: arrayMove(sourceItems, activeIndex, overIndex),
					});
					return;
				}

				const targetItems = lists[target];
				const targetIndex = over.data.current?.sortable?.index ?? targetItems.length;
				const nextLists = { ...lists };
				nextLists[source] = sourceItems.toSpliced(activeIndex, 1);
				nextLists[target] = targetItems.toSpliced(targetIndex, 0, sourceItems[activeIndex]);
				changedDuringDrag.current = true;
				setLists(nextLists);
			}}
			onDragEnd={({ active, over }) => {
				if (!over) {
					setLists(initialLists.current);
					changedDuringDrag.current = false;
					setActive(null);
					return;
				}

				const source = findContainer(lists, active.id);
				const target =
					findContainer(lists, over.id) ??
					(typeof over.id === 'string' && over.id in lists ? over.id : undefined);
				if (!source || !target) {
					setLists(initialLists.current);
					changedDuringDrag.current = false;
					setActive(null);
					return;
				}

				let nextLists = lists;
				if (!changedDuringDrag.current) {
					const sourceItems = lists[source];
					const targetItems = lists[target];
					const activeIndex = sourceItems.findIndex(({ id }) => id === active.id);
					if (activeIndex !== -1 && source === target) {
						const overIndex = targetItems.findIndex(({ id }) => id === over.id);
						const targetIndex = overIndex === -1 ? targetItems.length - 1 : overIndex;
						if (targetIndex !== activeIndex) {
							nextLists = {
								...lists,
								[source]: arrayMove(sourceItems, activeIndex, targetIndex),
							};
						}
					} else if (activeIndex !== -1) {
						const targetIndex = targetItems.findIndex(({ id }) => id === over.id);
						nextLists = {
							...lists,
							[source]: sourceItems.toSpliced(activeIndex, 1),
							[target]: targetItems.toSpliced(
								targetIndex === -1 ? targetItems.length : targetIndex,
								0,
								sourceItems[activeIndex],
							),
						};
					}
				}

				if (changedDuringDrag.current || nextLists !== lists) {
					setLists(nextLists);
					setGroups(mapValues(nextLists, (list) => list.map(({ item }) => item)));
				}
				changedDuringDrag.current = false;
				setActive(null);
			}}
			onDragCancel={() => {
				setLists(initialLists.current);
				changedDuringDrag.current = false;
				setActive(null);
			}}>
			{containers}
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
