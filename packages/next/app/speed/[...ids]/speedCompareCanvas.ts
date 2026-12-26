const STATS_CROP = {
	left: 0.005,
	top: 0.235,
	width: 0.187,
	height: 0.284,
};

const PROGRESS_BAR_CROP = {
	left: 0.638,
	top: 0.048,
	width: 0.248,
	height: 0.015,
};

function getCanvasContext(canvas: HTMLCanvasElement) {
	const { width, height } = canvas.getBoundingClientRect();
	if (!width || !height) return;

	const pixelRatio = window.devicePixelRatio || 1;
	const pixelWidth = Math.round(width * pixelRatio);
	const pixelHeight = Math.round(height * pixelRatio);
	if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
		canvas.width = pixelWidth;
		canvas.height = pixelHeight;
	}

	const context = canvas.getContext('2d');
	if (!context) return;
	context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
	return { context, width, height };
}

function drawCroppedRegion(
	context: CanvasRenderingContext2D,
	video: HTMLVideoElement,
	crop: { left: number; top: number; width: number; height: number },
	destination: { left: number; top: number; width: number; height: number },
) {
	context.drawImage(
		video,
		video.videoWidth * crop.left,
		video.videoHeight * crop.top,
		video.videoWidth * crop.width,
		video.videoHeight * crop.height,
		destination.left,
		destination.top,
		destination.width,
		destination.height,
	);
}

export function drawVideoFrame(
	video: HTMLVideoElement,
	canvas: HTMLCanvasElement,
	showStats: boolean,
) {
	if (
		video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
		!video.videoWidth ||
		!video.videoHeight
	) {
		return;
	}

	const target = getCanvasContext(canvas);
	if (!target) return;

	const targetAspect = target.width / target.height;
	const sourceAspect = video.videoWidth / video.videoHeight;
	let sourceWidth = video.videoWidth;
	let sourceHeight = video.videoHeight;
	let sourceLeft = 0;
	let sourceTop = 0;

	if (sourceAspect > targetAspect) {
		sourceWidth = video.videoHeight * targetAspect;
		sourceLeft = (video.videoWidth - sourceWidth) / 2;
	} else {
		sourceHeight = video.videoWidth / targetAspect;
		sourceTop = (video.videoHeight - sourceHeight) / 2;
	}

	target.context.drawImage(
		video,
		sourceLeft,
		sourceTop,
		sourceWidth,
		sourceHeight,
		0,
		0,
		target.width,
		target.height,
	);

	if (!showStats) return;

	const statsAspect =
		(STATS_CROP.width * video.videoWidth) / (STATS_CROP.height * video.videoHeight);
	const statsWidth = Math.min(target.width * 0.75, target.height * 0.32 * statsAspect);
	const statsHeight = statsWidth / statsAspect;
	drawCroppedRegion(target.context, video, STATS_CROP, {
		left: (target.width - statsWidth) / 2,
		top: 0,
		width: statsWidth,
		height: statsHeight,
	});
}

export function drawProgressBar(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
	if (
		video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
		!video.videoWidth ||
		!video.videoHeight
	) {
		return;
	}

	const target = getCanvasContext(canvas);
	if (!target) return;

	drawCroppedRegion(target.context, video, PROGRESS_BAR_CROP, {
		left: 0,
		top: 0,
		width: target.width,
		height: target.height,
	});
}
