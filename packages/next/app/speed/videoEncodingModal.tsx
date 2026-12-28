'use client';

import { DialogContent, DialogTitle, LinearProgress, Stack, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useEffect, useRef, useState } from 'react';

import reportError from '@/helpers/reportError';
import DialogWrapper from '@/providers/modal/dialogWrapper';
import useModalControls from '@/providers/modal/useModalControls';

import { encodeVideo, type VideoEncodingProgress } from './encodeVideo';

type Props = {
	file: File;
	onComplete: (file: File) => void;
	onError?: () => void;
};

export default function VideoEncodingModal({ file, onComplete, onError }: Props) {
	const { enqueueSnackbar } = useSnackbar();
	const { closeModal } = useModalControls();

	const started = useRef(false);
	const [progress, setProgress] = useState<VideoEncodingProgress>({
		phase: 'loading',
		progress: 0,
		etaSeconds: null,
	});

	useEffect(() => {
		if (started.current) return;
		started.current = true;

		encodeVideo(file, (nextProgress) => {
			setProgress(nextProgress);
		}).then(
			(encodedFile) => {
				onComplete(encodedFile);
				closeModal();
			},
			(encodingError) => {
				reportError(encodingError, enqueueSnackbar);
				onError?.();
				closeModal();
			},
		);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [file, onComplete]);

	return (
		<DialogWrapper
			maxWidth='xs'
			onClose={(_event, reason) => {
				if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
				closeModal();
			}}>
			<DialogTitle>Preparing Video</DialogTitle>
			<DialogContent>
				<Stack spacing={2}>
					<Typography>{file.name}</Typography>
					<LinearProgress
						variant={progress.phase === 'loading' ? 'indeterminate' : 'determinate'}
						value={progress.progress * 100}
					/>
					<Typography variant='body2'>
						{progress.phase === 'loading'
							? 'Loading video encoder...'
							: `Encoding: ${Math.round(progress.progress * 100)}%${
									progress.etaSeconds !== null
										? ` - about ${formatTime(progress.etaSeconds)} remaining`
										: ''
								}`}
					</Typography>
				</Stack>
			</DialogContent>
		</DialogWrapper>
	);
}

function formatTime(seconds: number) {
	if (seconds < 60) return `${Math.ceil(seconds)} sec`;
	const totalSeconds = Math.ceil(seconds);
	const minutes = Math.floor(totalSeconds / 60);
	const remainingSeconds = totalSeconds % 60;
	return remainingSeconds ? `${minutes} min ${remainingSeconds} sec` : `${minutes} min`;
}
