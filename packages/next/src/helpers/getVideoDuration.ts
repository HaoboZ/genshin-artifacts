export type VideoMetadata = {
	duration?: number;
	width?: number;
	height?: number;
};

export function getVideoMetadata(file: File) {
	return new Promise<VideoMetadata>((resolve) => {
		const video = document.createElement('video');
		const url = URL.createObjectURL(file);
		const finish = (metadata: VideoMetadata) => {
			URL.revokeObjectURL(url);
			resolve(metadata);
		};
		video.preload = 'metadata';
		video.onloadedmetadata = () =>
			finish({
				duration:
					Number.isFinite(video.duration) && video.duration > 0 ? video.duration : undefined,
				width: video.videoWidth || undefined,
				height: video.videoHeight || undefined,
			});
		video.onerror = () => finish({});
		video.src = url;
	});
}

export async function getVideoDuration(file: File) {
	return (await getVideoMetadata(file)).duration;
}
