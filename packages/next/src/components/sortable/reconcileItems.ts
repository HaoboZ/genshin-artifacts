import { nanoid } from 'nanoid';

export type SortableEntry<Item> = { id: string; item: Item };

function getIdentity(item: unknown): { id: boolean; value: unknown } {
	if (typeof item === 'object' && item !== null && 'id' in item) {
		const id = (item as { id?: unknown }).id;
		if (id !== undefined && id !== null) return { id: true, value: id };
	}
	return { id: false, value: item };
}

export default function reconcileItems<Item>(
	items: Item[],
	previous: SortableEntry<Item>[],
): SortableEntry<Item>[] {
	const idsByValue = new Map<unknown, string[]>();
	const idsById = new Map<unknown, string[]>();

	for (const { id, item } of previous) {
		const identity = getIdentity(item);
		const ids = identity.id ? idsById : idsByValue;
		const queue = ids.get(identity.value) ?? [];
		queue.push(id);
		ids.set(identity.value, queue);
	}

	return items.map((item) => {
		const identity = getIdentity(item);
		const ids = identity.id ? idsById : idsByValue;
		const id = ids.get(identity.value)?.shift() ?? nanoid();
		return { id, item };
	});
}
