'use client';

import { DialogContent, DialogTitle, LinearProgress, Stack, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useEffect, useRef, useState } from 'react';

import { formatFileSize } from '@/helpers/formatFileSize';
import reportError from '@/helpers/reportError';
import DialogWrapper from '@/providers/modal/dialogWrapper';
import useModalControls from '@/providers/modal/useModalControls';

import { encodeVideo, type VideoEncodingProgress, type VideoEncodingResult } from './encodeVideo';

type Props = {
	file: File;
	onComplete: (result: VideoEncodingResult) => void;
	onError?: () => void;
};

export default function VideoEncodingModal({ file, onComplete, onError }: Props) {
	const { enqueueSnackbar } = useSnackbar();
	const { closeModal, events } = useModalControls();

	const started = useRef(false);
	const settled = useRef(false);
	const [progress, setProgress] = useState<VideoEncodingProgress>({
		phase: 'loading',
		progress: 0,
		etaSeconds: null,
	});

	useEffect(() => {
		const controller = new AbortController();
		const handleClose = () => {
			if (settled.current) return;
			settled.current = true;
			controller.abort();
			onError?.();
		};

		events.on('close', handleClose);

		if (!started.current) {
			started.current = true;
			void encodeVideo(file, setProgress, controller.signal).then(
				(result) => {
					if (settled.current) return;
					settled.current = true;
					onComplete(result);
					closeModal();
				},
				(encodingError: unknown) => {
					if (settled.current) return;
					settled.current = true;
					if (!(encodingError instanceof DOMException && encodingError.name === 'AbortError')) {
						reportError(encodingError, enqueueSnackbar);
					}
					onError?.();
					closeModal();
				},
			);
		}

		return () => {
			events.off('close', handleClose);
		};
		// Modal props and controls belong to this modal instance.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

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
					<Typography>
						{file.name} - {formatFileSize(file.size)}
					</Typography>
					<LinearProgress
						variant={progress.phase === 'loading' ? 'indeterminate' : 'determinate'}
						value={progress.progress * 100}
					/>
					<Typography variant='body2'>{getStatusText(progress)}</Typography>
				</Stack>
			</DialogContent>
		</DialogWrapper>
	);
}

function getStatusText({ phase, progress, etaSeconds }: VideoEncodingProgress) {
	if (phase === 'loading') return 'Loading video encoder...';
	if (phase === 'finalizing') return 'Finalizing video...';
	return `Encoding: ${Math.round(progress * 100)}%${
		etaSeconds !== null ? ` - about ${formatTime(etaSeconds)} remaining` : ''
	}`;
}

function formatTime(seconds: number) {
	if (seconds < 60) return `${Math.ceil(seconds)} sec`;
	const totalSeconds = Math.ceil(seconds);
	const minutes = Math.floor(totalSeconds / 60);
	const remainingSeconds = totalSeconds % 60;
	return remainingSeconds ? `${minutes} min ${remainingSeconds} sec` : `${minutes} min`;
}
