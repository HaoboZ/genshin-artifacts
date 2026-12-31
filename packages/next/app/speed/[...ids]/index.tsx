'use client';

import { Stack } from '@mui/material';
import { useRouter } from 'next/navigation';
import { useSnackbar } from 'notistack';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { prop } from 'remeda';

import reportError from '@/helpers/reportError';
import useEventListener from '@/hooks/useEventListener';

import { drawProgressBar, drawVideoFrame } from './speedCompareCanvas';
import SpeedComparePlaybackControls from './speedComparePlaybackControls';
import SpeedCompareRouteList from './speedCompareRouteList';
import { type CompareRoute, type PlayableRoute } from './speedCompareTypes';
import SpeedCompareVideoGrid from './speedCompareVideoGrid';

export default function SpeedCompare({ routes }: { routes: CompareRoute[] }) {
	const { enqueueSnackbar } = useSnackbar();
	const router = useRouter();

	const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
	const canvasRefs = useRef<Array<HTMLCanvasElement | null>>([]);
	const progressCanvasRefs = useRef<Array<HTMLCanvasElement | null>>([]);
	const [comparedRoutes, setComparedRoutes] = useState(routes);
	const playableRoutes = useMemo<PlayableRoute[]>(
		() =>
			comparedRoutes.flatMap((route, routeIndex) =>
				route.src ? [{ ...route, src: route.src, routeIndex }] : [],
			),
		[comparedRoutes],
	);
	const [durations, setDurations] = useState<Record<string, number>>({});
	const [playhead, setPlayhead] = useState(0);
	const [isPlaying, setIsPlaying] = useState(false);
	const [showStats, setShowStats] = useState(true);
	const [muted, setMuted] = useState(false);
	const [volume, setVolume] = useState(1);
	const [playbackAnchor, setPlaybackAnchor] = useState({ time: 0, startedAt: 0 });

	useEventListener(typeof window === 'undefined' ? null : window, 'popstate', () => {
		const routeIds = window.location.pathname
			.split('/')
			.filter(Boolean)
			.slice(1)
			.map(decodeURIComponent);
		setComparedRoutes(routes.filter((route) => routeIds.includes(route.id)));
	});

	const maximumOffset = playableRoutes.length
		? Math.max(...playableRoutes.map(prop('offset')))
		: 0;
	const startDelays = useMemo(
		() => playableRoutes.map((route) => (maximumOffset - route.offset) / 1000),
		[maximumOffset, playableRoutes],
	);
	const seekMax = Math.max(
		0,
		...playableRoutes.map((route, index) => {
			const duration = durations[route.id] ?? 0;
			return duration > 0 ? duration + startDelays[index] : 0;
		}),
	);
	const canvasAspectRatio = playableRoutes.length ? 16 / (9 * playableRoutes.length) : 1;

	const updatePlayhead = useCallback(
		(time: number) => setPlayhead(Math.max(0, Math.min(time, seekMax))),
		[seekMax],
	);

	const startDueVideos = useCallback(
		(time: number) => {
			playableRoutes.forEach((_, index) => {
				if (time < startDelays[index]) return;
				const video = videoRefs.current[index];
				if (!video || !video.paused) return;

				const relativeTime = time - startDelays[index];
				const target = Number.isFinite(video.duration)
					? Math.min(video.duration, relativeTime)
					: relativeTime;
				if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
					video.currentTime = target;
				}
				if (Number.isFinite(video.duration) && target >= video.duration) return;

				void video.play().catch((error: unknown) => {
					if (error instanceof DOMException && error.name === 'AbortError') return;
					setIsPlaying(false);
					videoRefs.current.forEach((item) => item?.pause());
					reportError(error, enqueueSnackbar);
				});
			});
		},
		[enqueueSnackbar, playableRoutes, startDelays],
	);

	const syncVideos = useCallback(
		(time: number, shouldPlay: boolean) => {
			playableRoutes.forEach((_, index) => {
				const video = videoRefs.current[index];
				if (!video) return;

				const relativeTime = time - startDelays[index];
				if (relativeTime < 0) {
					video.pause();
					if (video.readyState >= HTMLMediaElement.HAVE_METADATA && video.currentTime > 0.02) {
						video.currentTime = 0;
					}
					return;
				}

				const target = Number.isFinite(video.duration)
					? Math.min(video.duration, relativeTime)
					: relativeTime;
				if (
					video.readyState >= HTMLMediaElement.HAVE_METADATA &&
					Math.abs(video.currentTime - target) > 0.05
				) {
					video.currentTime = target;
				}

				if (!shouldPlay) video.pause();
			});

			if (shouldPlay) startDueVideos(time);
		},
		[playableRoutes, startDelays, startDueVideos],
	);

	const drawFrames = useCallback(() => {
		playableRoutes.forEach((route, index) => {
			const video = videoRefs.current[index];
			const canvas = canvasRefs.current[index];
			if (!video || !canvas) return;

			drawVideoFrame(video, canvas, showStats);
			const progressCanvas = progressCanvasRefs.current[route.routeIndex];
			if (progressCanvas) drawProgressBar(video, progressCanvas);
		});
	}, [playableRoutes, showStats]);

	useEffect(() => {
		const observer = new ResizeObserver(drawFrames);
		canvasRefs.current.forEach((canvas) => {
			if (canvas) observer.observe(canvas);
		});
		progressCanvasRefs.current.forEach((canvas) => {
			if (canvas) observer.observe(canvas);
		});
		drawFrames();
		return () => observer.disconnect();
	}, [drawFrames]);

	useEffect(() => {
		videoRefs.current.forEach((video) => {
			if (!video) return;
			video.muted = muted;
			video.volume = volume;
		});
	}, [muted, playableRoutes, volume]);

	useEffect(() => {
		if (!isPlaying) return;

		let frame = 0;
		const draw = () => {
			drawFrames();
			frame = requestAnimationFrame(draw);
		};
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}, [drawFrames, isPlaying]);

	useEffect(() => {
		videoRefs.current.forEach((video) => {
			if (!video) return;
			video.muted = muted;
			video.volume = volume;
		});
	}, [muted, playableRoutes, volume]);

	useEffect(() => {
		if (!isPlaying) return;

		const timer = window.setInterval(() => {
			const time = Math.min(
				playbackAnchor.time + (performance.now() - playbackAnchor.startedAt) / 1000,
				seekMax,
			);
			updatePlayhead(time);
			startDueVideos(time);

			if (time >= seekMax) {
				videoRefs.current.forEach((video) => video?.pause());
				setIsPlaying(false);
			}
		}, 30);

		return () => window.clearInterval(timer);
	}, [isPlaying, playbackAnchor, seekMax, startDueVideos, updatePlayhead]);

	return (
		<Stack spacing={1}>
			<SpeedCompareRouteList
				routes={comparedRoutes}
				progressCanvasRefs={progressCanvasRefs}
				onRemove={(id) => {
					videoRefs.current.forEach((video) => {
						if (!video) return;
						video.pause();
						if (video.readyState >= HTMLMediaElement.HAVE_METADATA) video.currentTime = 0;
					});
					setIsPlaying(false);
					setPlaybackAnchor({ time: 0, startedAt: 0 });
					updatePlayhead(0);
					const remainingRoutes = comparedRoutes.filter((route) => route.id !== id);
					setComparedRoutes(remainingRoutes);
					if (remainingRoutes.length > 1) {
						const href = `/speed/${remainingRoutes.map(({ id }) => encodeURIComponent(id)).join('/')}`;
						window.history.pushState(null, '', href);
					} else {
						router.push('/speed');
					}
				}}
			/>
			<SpeedComparePlaybackControls
				playhead={playhead}
				isPlaying={isPlaying}
				seekMax={seekMax}
				playbackAnchor={playbackAnchor}
				showStats={showStats}
				muted={muted}
				volume={volume}
				setIsPlaying={setIsPlaying}
				setPlaybackAnchor={setPlaybackAnchor}
				setShowStats={setShowStats}
				setMuted={setMuted}
				setVolume={setVolume}
				updatePlayhead={updatePlayhead}
				syncVideos={syncVideos}
			/>
			<SpeedCompareVideoGrid
				routes={playableRoutes}
				aspectRatio={canvasAspectRatio}
				muted={muted}
				videoRefs={videoRefs}
				canvasRefs={canvasRefs}
				drawFrames={drawFrames}
				onLoadedMetadata={(index, video) => {
					video.muted = muted;
					video.volume = volume;
					const duration = Number.isFinite(video.duration) ? video.duration : 0;
					if (duration > 0) video.currentTime = Math.min(0.001, duration / 2);
					setDurations((current) => ({
						...current,
						[playableRoutes[index].id]: duration,
					}));
					syncVideos(playhead, isPlaying);
				}}
			/>
		</Stack>
	);
}
