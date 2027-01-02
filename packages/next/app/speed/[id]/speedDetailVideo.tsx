'use client';

import { Paper, Stack, Typography } from '@mui/material';
import { useRef } from 'react';

import VideoFileSize from '@/components/videoFileSize';
import VideoPlayer from '@/components/videoPlayer';

import { resolveSpeedVideoUrl } from '../fetchSpeedData';

export default function SpeedDetailVideo({ video }: { video?: string }) {
	const videoRef = useRef<HTMLVideoElement>(null);
	const videoUrl = resolveSpeedVideoUrl(video);

	return (
		<Paper sx={{ p: 2 }}>
			{videoUrl ? (
				<Stack spacing={1}>
					<Typography>
						Video - <VideoFileSize url={videoUrl} />
					</Typography>
					<VideoPlayer ref={videoRef} src={videoUrl} />
				</Stack>
			) : (
				<Typography>No video uploaded.</Typography>
			)}
		</Paper>
	);
}
