'use client';

import { FFmpeg } from '@ffmpeg/ffmpeg';

export type VideoEncodingProgress = {
	phase: 'loading' | 'encoding';
	progress: number;
	etaSeconds: number | null;
};

const CORE_BASE_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.13.0/dist/esm';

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

async function encode(file: File, onProgress: (progress: VideoEncodingProgress) => void) {
	onProgress({ phase: 'loading', progress: 0, etaSeconds: null });
	const encoder = await loadFFmpeg();
	const inputPath = `input.${file.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? 'mp4'}`;
	const outputPath = 'compressed.mp4';
	const startedAt = performance.now();

	const handleProgress = ({ progress }: { progress: number }) => {
		const fraction = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
		const elapsedSeconds = (performance.now() - startedAt) / 1000;
		onProgress({
			phase: 'encoding',
			progress: fraction,
			etaSeconds: fraction > 0 ? (elapsedSeconds * (1 - fraction)) / fraction : null,
		});
	};

	encoder.on('progress', handleProgress);
	try {
		await encoder.writeFile(inputPath, new Uint8Array(await file.arrayBuffer()));
		onProgress({ phase: 'encoding', progress: 0, etaSeconds: null });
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
		if (exitCode !== 0) throw new Error('Video encoding failed.');

		const data = await encoder.readFile(outputPath);
		if (typeof data === 'string') throw new Error('The encoded video could not be read.');
		const encodedName = `${file.name.replace(/\.[^.]+$/, '')}.mp4`;
		const encodedFile = new File([new Uint8Array(data).buffer], encodedName, {
			type: 'video/mp4',
		});
		await encoder.deleteFile(inputPath);
		await encoder.deleteFile(outputPath);
		onProgress({ phase: 'encoding', progress: 1, etaSeconds: 0 });
		return encodedFile;
	} catch (error) {
		encoder.terminate();
		if (ffmpeg === encoder) {
			ffmpeg = undefined;
			loading = undefined;
			if (coreUrl) URL.revokeObjectURL(coreUrl);
			coreUrl = undefined;
		}
		throw error;
	} finally {
		encoder.off('progress', handleProgress);
	}
}

export function encodeVideo(file: File, onProgress: (progress: VideoEncodingProgress) => void) {
	const result = encodingQueue.then(() => encode(file, onProgress));
	encodingQueue = result.then(
		() => undefined,
		() => undefined,
	);
	return result;
}
