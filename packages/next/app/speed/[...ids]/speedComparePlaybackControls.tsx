import {
	Pause as PauseIcon,
	PlayArrow as PlayIcon,
	Stop as StopIcon,
	VolumeOff as VolumeOffIcon,
	VolumeUp as VolumeUpIcon,
} from '@mui/icons-material';
import { FormControlLabel, IconButton, Slider, Stack, Switch, Typography } from '@mui/material';

function formatTime(time: number) {
	const tenths = Math.floor(time * 10);
	const minutes = Math.floor(tenths / 600);
	const seconds = Math.floor(tenths / 10) % 60;
	return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths % 10}`;
}

export default function SpeedComparePlaybackControls({
	playhead,
	isPlaying,
	seekMax,
	playbackAnchor,
	showStats,
	muted,
	volume,
	setIsPlaying,
	setPlaybackAnchor,
	setShowStats,
	setMuted,
	setVolume,
	updatePlayhead,
	syncVideos,
}: {
	playhead: number;
	isPlaying: boolean;
	seekMax: number;
	playbackAnchor: { time: number; startedAt: number };
	showStats: boolean;
	muted: boolean;
	volume: number;
	setIsPlaying: (playing: boolean) => void;
	setPlaybackAnchor: (anchor: { time: number; startedAt: number }) => void;
	setShowStats: (show: boolean) => void;
	setMuted: (muted: boolean) => void;
	setVolume: (volume: number) => void;
	updatePlayhead: (time: number) => void;
	syncVideos: (time: number, shouldPlay: boolean) => void;
}) {
	return (
		<Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
			<IconButton
				disabled={!isPlaying && (seekMax <= 0 || playhead >= seekMax)}
				onClick={() => {
					if (isPlaying) {
						const time = Math.min(
							playbackAnchor.time + (performance.now() - playbackAnchor.startedAt) / 1000,
							seekMax,
						);
						updatePlayhead(time);
						setIsPlaying(false);
						syncVideos(time, false);
					} else {
						if (seekMax <= 0 || playhead >= seekMax) return;
						setPlaybackAnchor({ time: playhead, startedAt: performance.now() });
						setIsPlaying(true);
						syncVideos(playhead, true);
					}
				}}>
				{isPlaying ? <PauseIcon /> : <PlayIcon />}
			</IconButton>
			<IconButton
				disabled={seekMax <= 0}
				onClick={() => {
					setIsPlaying(false);
					setPlaybackAnchor({ time: 0, startedAt: 0 });
					updatePlayhead(0);
					syncVideos(0, false);
				}}>
				<StopIcon />
			</IconButton>
			<Typography variant='caption' sx={{ pr: 1 }}>
				{formatTime(playhead)}
			</Typography>
			<Slider
				min={0}
				max={seekMax}
				step={0.1}
				value={playhead}
				disabled={seekMax <= 0}
				sx={{ '& .MuiSlider-thumb, & .MuiSlider-track': { transition: 'none' } }}
				onChange={(_, time) => {
					updatePlayhead(time);
					if (isPlaying) {
						setPlaybackAnchor({ time, startedAt: performance.now() });
					}
					syncVideos(time, isPlaying);
				}}
			/>
			<Typography variant='caption' sx={{ pl: 1 }}>
				{formatTime(seekMax)}
			</Typography>
			<IconButton
				onClick={() => {
					if (muted || volume === 0) {
						if (volume === 0) setVolume(1);
						setMuted(false);
					} else {
						setMuted(true);
					}
				}}>
				{muted || volume === 0 ? <VolumeOffIcon /> : <VolumeUpIcon />}
			</IconButton>
			<Slider
				size='small'
				min={0}
				max={1}
				step={0.05}
				value={muted ? 0 : volume}
				sx={{ width: 100 }}
				onChange={(_, value) => {
					setVolume(value);
					setMuted(value === 0);
				}}
			/>
			<FormControlLabel
				control={
					<Switch
						size='small'
						checked={showStats}
						onChange={(_, checked) => setShowStats(checked)}
					/>
				}
				label='Stats'
			/>
		</Stack>
	);
}
