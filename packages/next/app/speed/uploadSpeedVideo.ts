export async function uploadSpeedVideo(id: string, file: File) {
	const formData = new FormData();
	formData.append('file', file);

	const response = await fetch(`/api/speed/${encodeURIComponent(id)}/video`, {
		method: 'PUT',
		body: formData,
	});
	const result: { key?: string; error?: string } = await response.json();
	if (!response.ok) throw new Error(result.error || 'Video upload failed.');
	if (!result.key) throw new Error('Video upload response did not include an asset key.');
	return result.key;
}
