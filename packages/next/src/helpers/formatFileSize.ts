const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

export function formatFileSize(bytes: number) {
	if (!Number.isFinite(bytes) || bytes < 0) return '-';
	let value = bytes;
	let unitIndex = 0;
	while (value >= 1024 && unitIndex < UNITS.length - 1) {
		value /= 1024;
		unitIndex++;
	}
	const rounded = unitIndex === 0 || value >= 10 ? Math.round(value) : Number(value.toFixed(1));
	return `${rounded} ${UNITS[unitIndex]}`;
}
