'use client';

import { FFmpeg } from '@ffmpeg/ffmpeg';

import { getVideoMetadata } from '@/helpers/getVideoDuration';

import { type EtaEstimate, EtaEstimator, type EtaSummary } from './etaEstimator';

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
const SAMPLE_LOG_INTERVAL_MS = 1000;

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

function logEta(step: string, payload: Record<string, unknown>) {
	console.log(`[v0][eta] ${step} ${JSON.stringify(payload)}`);
}

function round(value: number | null | undefined, digits = 1) {
	if (typeof value !== 'number' || !Number.isFinite(value)) return null;
	const factor = 10 ** digits;
	return Math.round(value * factor) / factor;
}

function formatSummary(summary: EtaSummary) {
	return {
		execSec: round(summary.elapsedSeconds, 2),
		shape: summary.shape,
		errors: {
			all: {
				model: {
					n: summary.errors.all.model.samples,
					mae: round(summary.errors.all.model.maeSeconds, 1),
					bias: round(summary.errors.all.model.biasSeconds, 1),
				},
				linear: {
					n: summary.errors.all.linear.samples,
					mae: round(summary.errors.all.linear.maeSeconds, 1),
					bias: round(summary.errors.all.linear.biasSeconds, 1),
				},
			},
			late: {
				model: {
					n: summary.errors.late.model.samples,
					mae: round(summary.errors.late.model.maeSeconds, 1),
					bias: round(summary.errors.late.model.biasSeconds, 1),
				},
				linear: {
					n: summary.errors.late.linear.samples,
					mae: round(summary.errors.late.linear.maeSeconds, 1),
					bias: round(summary.errors.late.linear.biasSeconds, 1),
				},
			},
		},
		checkpoints: summary.checkpoints.map((checkpoint) => ({
			f: round(checkpoint.fraction, 2),
			t: round(checkpoint.elapsedSeconds, 2),
			eta: round(checkpoint.etaSeconds, 1),
			linear: round(checkpoint.linearEtaSeconds, 1),
		})),
	};
}

async function encode(file: File, onProgress: (progress: VideoEncodingProgress) => void) {
	const requestedAt = performance.now();
	onProgress({ phase: 'loading', progress: 0, etaSeconds: null });
	const [encoder, metadata] = await Promise.all([loadFFmpeg(), getVideoMetadata(file)]);
	const loadedAt = performance.now();
	const duration = metadata.duration;
	logEta('video', {
		name: file.name,
		bytes: file.size,
		type: file.type,
		durationSec: round(duration, 3),
		width: metadata.width ?? null,
		height: metadata.height ?? null,
	});

	const inputPath = `input.${file.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? 'mp4'}`;
	const outputPath = 'compressed.mp4';
	const estimator = new EtaEstimator({ durationSeconds: duration });
	let encodingStartedAt = 0;
	let lastFraction = 0;
	let lastEstimate: EtaEstimate = estimator.getLastEstimate();
	let lastSampleLoggedAt = -Infinity;
	let loggedCheckpoints = 0;

	const handleProgress = ({ progress, time }: { progress: number; time: number }) => {
		const elapsedSeconds = encodingStartedAt ? (performance.now() - encodingStartedAt) / 1000 : 0;
		const timeFraction = duration && time > 0 ? time / 1_000_000 / duration : Number.NaN;
		const rawFraction = Number.isFinite(timeFraction) ? timeFraction : progress;
		const clamped = Number.isFinite(rawFraction) ? Math.max(0, Math.min(1, rawFraction)) : 0;
		const fraction = Math.max(lastFraction, clamped);
		lastFraction = fraction;

		lastEstimate = estimator.addSample(elapsedSeconds, fraction);
		onProgress({ phase: 'encoding', progress: fraction, etaSeconds: lastEstimate.etaSeconds });

		const checkpoints = estimator.getCheckpoints();
		const newCheckpoints = checkpoints.slice(loggedCheckpoints);
		if (newCheckpoints.length > 0) {
			loggedCheckpoints = checkpoints.length;
			for (const checkpoint of newCheckpoints) {
				logEta('checkpoint', {
					f: round(checkpoint.fraction, 2),
					t: round(checkpoint.elapsedSeconds, 2),
					eta: round(checkpoint.etaSeconds, 1),
					linear: round(checkpoint.linearEtaSeconds, 1),
				});
			}
		}

		const now = performance.now();
		if (now - lastSampleLoggedAt >= SAMPLE_LOG_INTERVAL_MS) {
			lastSampleLoggedAt = now;
			logEta('sample', {
				t: round(elapsedSeconds, 2),
				f: round(fraction, 4),
				eta: round(lastEstimate.etaSeconds, 1),
				linear: round(lastEstimate.linearEtaSeconds, 1),
				localRate: round(lastEstimate.localRateSeconds, 1),
				prefixTotal: round(lastEstimate.prefixTotalSeconds, 1),
				localTotal: round(lastEstimate.localTotalSeconds, 1),
				weight: round(lastEstimate.localWeight, 2),
				rawTotal: round(lastEstimate.rawProjectedTotalSeconds, 1),
				total: round(lastEstimate.projectedTotalSeconds, 1),
			});
		}
	};

	try {
		const readStartedAt = performance.now();
		const inputData = await file.arrayBuffer();
		const readMs = performance.now() - readStartedAt;
		const writeStartedAt = performance.now();
		await encoder.writeFile(inputPath, new Uint8Array(inputData));
		const writeMs = performance.now() - writeStartedAt;
		logEta('prepared', {
			loadMs: round(loadedAt - requestedAt, 0),
			readMs: round(readMs, 0),
			writeMs: round(writeMs, 0),
		});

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
		const execMs = performance.now() - encodingStartedAt;
		if (exitCode !== 0) throw new Error('Video encoding failed.');
		onProgress({ phase: 'finalizing', progress: 1, etaSeconds: 0 });

		const summary = estimator.finish(execMs / 1000);
		logEta('summary', { file: file.name, ...formatSummary(summary) });

		const finalizeStartedAt = performance.now();
		const data = await encoder.readFile(outputPath);
		if (typeof data === 'string') throw new Error('The encoded video could not be read.');
		const encodedName = `${file.name.replace(/\.[^.]+$/, '')}.mp4`;
		const encodedFile = new File([new Uint8Array(data).buffer], encodedName, {
			type: 'video/mp4',
		});
		await encoder.deleteFile(inputPath);
		await encoder.deleteFile(outputPath);
		const finalizeMs = performance.now() - finalizeStartedAt;
		const keptEncoded = encodedFile.size < file.size;
		logEta('done', {
			file: file.name,
			execSec: round(execMs / 1000, 2),
			finalizeMs: round(finalizeMs, 0),
			totalMs: round(performance.now() - requestedAt, 0),
			inputBytes: file.size,
			encodedBytes: encodedFile.size,
			kept: keptEncoded ? 'encoded' : 'original',
		});
		return {
			file: keptEncoded ? encodedFile : file,
			original: file,
			encoded: encodedFile,
		} satisfies VideoEncodingResult;
	} catch (error) {
		logEta('failed', {
			file: file.name,
			f: round(lastFraction, 4),
			eta: round(lastEstimate.etaSeconds, 1),
			localRate: round(lastEstimate.localRateSeconds, 1),
			message: error instanceof Error ? error.message : String(error),
		});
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
