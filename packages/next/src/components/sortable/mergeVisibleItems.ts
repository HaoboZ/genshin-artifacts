export default function mergeVisibleItems<Item>(
	current: Item[],
	currentVisible: Item[],
	nextVisible: Item[],
): Item[] {
	const visible = new Set(currentVisible);
	let nextIndex = 0;
	const merged = current.flatMap((item) => {
		if (!visible.has(item)) return [item];
		if (nextIndex >= nextVisible.length) return [];
		return [nextVisible[nextIndex++]];
	});
	return [...merged, ...nextVisible.slice(nextIndex)];
}
