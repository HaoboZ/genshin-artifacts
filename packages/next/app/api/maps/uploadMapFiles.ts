import { auth } from '@/firebase';

const CONTENT_TYPES: Record<string, string> = {
	png: 'image/png',
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	webp: 'image/webp',
	gif: 'image/gif',
	mp4: 'video/mp4',
	webm: 'video/webm',
};

export async function uploadMapFiles(id: string, files: File[]) {
	const user = auth.currentUser;
	if (!user) throw new Error('Sign in with Google to manage maps.');

	const token = await user.getIdToken();

	for (const file of files) {
		const extension = file.name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase();
		const contentType =
			(extension && CONTENT_TYPES[extension]) ||
			(file.type && Object.values(CONTENT_TYPES).includes(file.type) ? file.type : undefined);
		if (!contentType) throw new Error(`Unsupported file type: ${file.name}`);

		const response = await fetch(
			`${process.env.NEXT_PUBLIC_ROUTE_URL}/maps/${encodeURIComponent(id)}`,
			{
				method: 'PUT',
				headers: {
					'Authorization': `Bearer ${token}`,
					'Content-Type': contentType,
				},
				body: file,
			},
		);
		const result: { key?: string; error?: string } = await response.json();
		if (!response.ok) throw new Error(result.error || `Upload failed for ${file.name}.`);
		if (!result.key)
			throw new Error(`Upload response for ${file.name} did not include an asset key.`);
	}
}
