import { auth } from '@/firebase';

const VIDEO_TYPES: Record<string, string> = {
	mp4: 'video/mp4',
	webm: 'video/webm',
	mov: 'video/quicktime',
};

export async function uploadSpeedVideo(id: string, file: File) {
	const user = auth.currentUser;
	if (!user) throw new Error('Sign in with Google to manage speed entries.');

	const token = await user.getIdToken();
	const extension = file.name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase();
	const contentType =
		(extension && VIDEO_TYPES[extension]) ||
		(file.type && Object.values(VIDEO_TYPES).includes(file.type) ? file.type : undefined);
	if (!contentType) throw new Error('Unsupported video type. Use MP4, WebM, or MOV.');

	const response = await fetch(
		`${process.env.NEXT_PUBLIC_ROUTE_URL}/speed/${encodeURIComponent(id)}`,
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
	if (!response.ok) throw new Error(result.error || 'Video upload failed.');
	if (!result.key) throw new Error('Video upload response did not include an asset key.');
	return result.key;
}
