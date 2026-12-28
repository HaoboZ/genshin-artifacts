'use client';

import { FFmpeg } from '@ffmpeg/ffmpeg';

import { getVideoDuration } from '@/helpers/getVideoDuration';

export type VideoEncodingProgress = {
	phase: 'loading' | 'encoding' | 'finalizing';
	progress: number;
	etaSeconds: number | null;
};

export type VideoEncodingResult = {
	file: File;
	original: File;
	encoded: File;
};

const CORE_BASE_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.13.0/dist/esm';
const ETA_WARMUP_SECONDS = 3;
const ETA_MIN_WINDOW_SECONDS = 1;
const ETA_MAX_WINDOW_SECONDS = 10;

let ffmpeg: FFmpeg | undefined;
let loading: Promise<void> | undefined;
let coreUrl: string | undefined;
let encodingQueue: Promise<void> = Promise.resolve();

async function loadFFmpeg() {
	if (!ffmpeg) ffmpeg = new FFmpeg();
	const instance = ffmpeg;

	if (!loading) {
		loading = (async () => {
			const coreResponse = await fetch(`${CORE_BASE_URL}/ffmpeg-core.js`);
			if (!coreResponse.ok) throw new Error('Could not download the video encoder.');
			coreUrl = URL.createObjectURL(
				new Blob([await coreResponse.text()], { type: 'text/javascript' }),
			);
			await instance.load({
				coreURL: coreUrl,
				wasmURL: `${CORE_BASE_URL}/ffmpeg-core.wasm`,
				threads: 1,
			});
		})().catch((error: unknown) => {
			instance.terminate();
			if (coreUrl) URL.revokeObjectURL(coreUrl);
			coreUrl = undefined;
			ffmpeg = undefined;
			loading = undefined;
			throw error;
		});
	}

	await loading;
	return instance;
}

function pickSmallerFile(original: File, encoded: File) {
	return encoded.size < original.size ? encoded : original;
}

async function encode(
	file: File,
	onProgress: (progress: VideoEncodingProgress) => void,
	signal?: AbortSignal,
) {
	const throwIfAborted = () => {
		if (signal?.aborted) throw new DOMException('Video encoding was cancelled.', 'AbortError');
	};
	const handleAbort = () => {
		const instance = ffmpeg;
		if (!instance) return;
		instance.terminate();
		if (ffmpeg === instance) {
			ffmpeg = undefined;
			loading = undefined;
			if (coreUrl) URL.revokeObjectURL(coreUrl);
			coreUrl = undefined;
		}
	};
	signal?.addEventListener('abort', handleAbort, { once: true });

	let encoder: FFmpeg | undefined;
	let handleProgress: ((event: { progress: number; time: number }) => void) | undefined;
	try {
		throwIfAborted();
		onProgress({ phase: 'loading', progress: 0, etaSeconds: null });
		const [loadedEncoder, duration] = await Promise.all([loadFFmpeg(), getVideoDuration(file)]);
		encoder = loadedEncoder;
		throwIfAborted();

		const inputPath = `input.${file.name.match(/\\.([a-z0-9]+)$/i)?.[1] ?? 'mp4'}`;
		const outputPath = 'compressed.mp4';
		let encodingStartedAt = 0;
		let lastFraction = 0;
		const progressSamples: { time: number; fraction: number }[] = [];

		const reportProgress = (rawFraction: number) => {
			const clamped = Number.isFinite(rawFraction) ? Math.max(0, Math.min(1, rawFraction)) : 0;
			const fraction = Math.max(lastFraction, clamped);
			lastFraction = fraction;
			const elapsedSeconds = encodingStartedAt
				? (performance.now() - encodingStartedAt) / 1000
				: 0;
			let etaSeconds: number | null = null;
			if (encodingStartedAt && elapsedSeconds >= ETA_WARMUP_SECONDS) {
				progressSamples.push({ time: elapsedSeconds, fraction });
				const windowStart = elapsedSeconds - ETA_MAX_WINDOW_SECONDS;
				while (progressSamples.length > 2 && progressSamples[1].time <= windowStart) {
					progressSamples.shift();
				}
				if (progressSamples.length >= 2) {
					const oldest = progressSamples[0];
					const deltaTime = elapsedSeconds - oldest.time;
					const deltaFraction = fraction - oldest.fraction;
					if (deltaTime >= ETA_MIN_WINDOW_SECONDS && deltaFraction > 0) {
						etaSeconds = (1 - fraction) / (deltaFraction / deltaTime);
					}
				}
			}
			onProgress({
				phase: 'encoding',
				progress: fraction,
				etaSeconds,
			});
		};

		handleProgress = ({ progress, time }: { progress: number; time: number }) => {
			const timeFraction = duration && time > 0 ? time / 1_000_000 / duration : Number.NaN;
			reportProgress(Number.isFinite(timeFraction) ? timeFraction : progress);
		};

		throwIfAborted();
		await encoder.writeFile(inputPath, new Uint8Array(await file.arrayBuffer()));
		throwIfAborted();
		onProgress({ phase: 'encoding', progress: 0, etaSeconds: null });
		encodingStartedAt = performance.now();
		encoder.on('progress', handleProgress);
		const exitCode = await encoder.exec([
			'-i',
			inputPath,
			'-vf',
			'scale=-2:720',
			'-c:v',
			'libx264',
			'-crf',
			'24',
			'-pix_fmt',
			'yuv420p',
			'-movflags',
			'+faststart',
			'-c:a',
			'aac',
			'-b:a',
			'128k',
			outputPath,
		]);
		throwIfAborted();
		if (exitCode !== 0) throw new Error('Video encoding failed.');
		onProgress({ phase: 'finalizing', progress: 1, etaSeconds: 0 });

		const data = await encoder.readFile(outputPath);
		throwIfAborted();
		if (typeof data === 'string') throw new Error('The encoded video could not be read.');
		const encodedName = `${file.name.replace(/\\.[^.]+$/, '')}.mp4`;
		const encodedFile = new File([new Uint8Array(data).buffer], encodedName, {
			type: 'video/mp4',
		});
		await encoder.deleteFile(inputPath);
		await encoder.deleteFile(outputPath);
		return {
			file: pickSmallerFile(file, encodedFile),
			original: file,
			encoded: encodedFile,
		} satisfies VideoEncodingResult;
	} catch (error) {
		if (encoder && ffmpeg === encoder) {
			encoder.terminate();
			ffmpeg = undefined;
			loading = undefined;
			if (coreUrl) URL.revokeObjectURL(coreUrl);
			coreUrl = undefined;
		}
		throw error;
	} finally {
		signal?.removeEventListener('abort', handleAbort);
		if (encoder && handleProgress) encoder.off('progress', handleProgress);
	}
}

export function encodeVideo(
	file: File,
	onProgress: (progress: VideoEncodingProgress) => void,
	signal?: AbortSignal,
) {
	const result = encodingQueue.then(() => encode(file, onProgress, signal));
	encodingQueue = result.then(
		() => undefined,
		() => undefined,
	);
	return result;
}
