import { createWorker, PSM } from 'tesseract.js';

type SpeedMeasurements = Partial<{
	distance: number;
	velocity: number;
	maxVelocity: number;
}>;
type OcrWorker = Awaited<ReturnType<typeof createWorker>>;

let workerPromise: Promise<OcrWorker> | undefined;
let extractionQueue: Promise<void> = Promise.resolve();

export function extractSpeedMeasurements(file: File) {
	const result = extractionQueue.then(async () => {
		const worker = await getWorker();
		const frame = await getLastFrameCrop(file);
		await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
		const { data } = await worker.recognize(frame);
		const measurements = parseSpeedMeasurements(data.text);
		if (!Object.keys(measurements).length) {
			throw new Error(
				`Could not detect speed measurements in the video's last frame. OCR: ${data.text}`,
			);
		}
		return measurements;
	});

	extractionQueue = result.then(
		() => undefined,
		() => undefined,
	);
	return result;
}

function getWorker() {
	if (!workerPromise) {
		workerPromise = createWorker('eng').catch((error) => {
			workerPromise = undefined;
			throw error;
		});
	}
	return workerPromise;
}

async function getLastFrameCrop(file: File) {
	const video = document.createElement('video');
	const url = URL.createObjectURL(file);
	video.muted = true;
	video.preload = 'auto';

	try {
		await new Promise<void>((resolve, reject) => {
			video.addEventListener('loadedmetadata', () => resolve(), { once: true });
			video.addEventListener(
				'error',
				() => reject(new Error('Could not load the video for measurement detection.')),
				{ once: true },
			);
			video.src = url;
			video.load();
		});

		if (!Number.isFinite(video.duration) || video.duration <= 0) {
			throw new Error('Video has no readable duration.');
		}

		const lastFrameTime = Math.max(0, video.duration - 0.001);
		if (lastFrameTime > 0) {
			await new Promise<void>((resolve, reject) => {
				video.addEventListener('seeked', () => resolve(), { once: true });
				video.addEventListener(
					'error',
					() => reject(new Error('Could not seek to the last video frame.')),
					{ once: true },
				);
				video.currentTime = lastFrameTime;
			});
		} else {
			if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
				await new Promise<void>((resolve, reject) => {
					video.addEventListener('loadeddata', () => resolve(), { once: true });
					video.addEventListener(
						'error',
						() => reject(new Error('Could not read the last video frame.')),
						{ once: true },
					);
				});
			}
		}

		const crop = {
			left: Math.floor(video.videoWidth * 0.005),
			top: Math.floor(video.videoHeight * 0.235),
			width: Math.floor(video.videoWidth * 0.187),
			height: Math.floor(video.videoHeight * 0.284),
		};
		const canvas = document.createElement('canvas');
		canvas.width = crop.width * 3;
		canvas.height = crop.height * 3;
		const context = canvas.getContext('2d', { willReadFrequently: true });
		if (!context) throw new Error('Could not prepare the video frame for text detection.');
		context.imageSmoothingEnabled = false;
		context.drawImage(
			video,
			crop.left,
			crop.top,
			crop.width,
			crop.height,
			0,
			0,
			canvas.width,
			canvas.height,
		);

		const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
		for (let index = 0; index < pixels.data.length; index += 4) {
			const luminance =
				pixels.data[index] * 0.299 +
				pixels.data[index + 1] * 0.587 +
				pixels.data[index + 2] * 0.114;
			const value = luminance > 105 ? 255 : 0;
			pixels.data[index] = value;
			pixels.data[index + 1] = value;
			pixels.data[index + 2] = value;
			pixels.data[index + 3] = 255;
		}
		context.putImageData(pixels, 0, 0);
		return canvas;
	} finally {
		video.removeAttribute('src');
		video.load();
		URL.revokeObjectURL(url);
	}
}

function parseSpeedMeasurements(text: string): SpeedMeasurements {
	const lines = text.split(/\r?\n/);
	const readValue = (label: RegExp) => {
		for (const line of lines) {
			const match = line.match(label);
			if (match) {
				const value = Number(match[1].replace(',', '.'));
				if (Number.isFinite(value)) return value;
			}
		}
	};

	const distance = readValue(/^\s*d?istance\s*[:.;]?\s*(\d+(?:[.,]\d+)?)/i);
	const velocity = readValue(/^\s*velocity\s*[:.;]?\s*(\d+(?:[.,]\d+)?)/i);
	const maxVelocity = readValue(/^\s*max\s*v(?:elocity)?\s*[:.;]?\s*(\d+(?:[.,]\d+)?)/i);

	return {
		...(distance !== undefined ? { distance } : {}),
		...(velocity !== undefined ? { velocity } : {}),
		...(maxVelocity !== undefined ? { maxVelocity } : {}),
	};
}
