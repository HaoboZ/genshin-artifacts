export async function fetchAssetFileSize(url: string) {
	try {
		const response = await fetch(url, { method: 'HEAD' });
		if (response.ok) {
			const length = response.headers.get('content-length');
			if (length) {
				const size = Number(length);
				if (Number.isFinite(size)) return size;
			}
		}
	} catch {
		// Some asset servers do not allow HEAD; fall through to a GET request.
	}

	const response = await fetch(url);
	if (!response.ok) throw new Error(`Failed to read file size (${response.status}).`);
	const length = response.headers.get('content-length');
	await response.body?.cancel();
	if (!length) throw new Error('The server did not report a file size.');
	const size = Number(length);
	if (!Number.isFinite(size)) throw new Error('Invalid file size response.');
	return size;
}
