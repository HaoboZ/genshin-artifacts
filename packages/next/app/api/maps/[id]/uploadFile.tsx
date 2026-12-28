'use client';

import { Button } from '@mui/material';
import { useSnackbar } from 'notistack';
import { type ChangeEvent, useState } from 'react';

import { type VideoEncodingResult } from '@/components/videoEncoding/encodeVideo';
import { getVideoDuration } from '@/helpers/getVideoDuration';
import reportError from '@/helpers/reportError';
import { useModal } from '@/providers/modal';
import dynamicModal from '@/providers/modal/dynamicModal';

const VideoEncodingModal = dynamicModal(
	() => import('@/components/videoEncoding/videoEncodingModal'),
);

const VIDEO_EXTENSIONS = /\.(mp4|m4v|mov|webm)$/i;

function isVideoFile(file: File) {
	return file.type.startsWith('video/') || VIDEO_EXTENSIONS.test(file.name);
}

export default function UploadFile({
	onUpload,
	multiple,
}: {
	onUpload: (files: File[], videoDuration?: number) => Promise<void>;
	multiple?: boolean;
}) {
	const { showModal } = useModal();
	const { enqueueSnackbar } = useSnackbar();

	const [loading, setLoading] = useState(false);

	const encodeWithModal = (file: File) =>
		new Promise<File | undefined>((resolve) => {
			showModal(VideoEncodingModal, {
				props: {
					file,
					onComplete: (result: VideoEncodingResult) => resolve(result.file),
					onError: () => resolve(undefined),
				},
			});
		});

	async function handleFiles(files: File[]) {
		setLoading(true);
		try {
			const videoFile = files.find(isVideoFile);
			let uploadFiles = files;
			let uploadVideo = videoFile;
			if (videoFile) {
				uploadVideo = await encodeWithModal(videoFile);
				if (!uploadVideo) return;
				uploadFiles = files.map((file) => (file === videoFile ? uploadVideo! : file));
			}
			await onUpload(uploadFiles, uploadVideo ? await getVideoDuration(uploadVideo) : undefined);
		} catch (error) {
			reportError(error, enqueueSnackbar);
		} finally {
			setLoading(false);
		}
	}

	return (
		<Button component='label' variant='contained' loading={loading}>
			Upload Image/Video
			<input
				hidden
				type='file'
				accept='.json, image/*, video/*'
				multiple={multiple}
				onChange={(e: ChangeEvent<HTMLInputElement>) => {
					const files = e.target.files;
					if (!files?.length) {
						reportError(new Error('No File Uploaded'), enqueueSnackbar);
						return;
					}
					const selectedFiles = multiple ? Array.from(files) : [files[0]];
					e.target.value = '';
					void handleFiles(selectedFiles);
				}}
			/>
		</Button>
	);
}
