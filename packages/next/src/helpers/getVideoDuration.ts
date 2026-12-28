export function getVideoDuration(file: File) {
	return new Promise<number | undefined>((resolve) => {
		const video = document.createElement('video');
		const url = URL.createObjectURL(file);
		const finish = (duration?: number) => {
			URL.revokeObjectURL(url);
			resolve(duration);
		};
		video.preload = 'metadata';
		video.onloadedmetadata = () =>
			finish(Number.isFinite(video.duration) && video.duration > 0 ? video.duration : undefined);
		video.onerror = () => finish();
		video.src = url;
	});
}
