import { Button } from '@mui/material';

import useAsyncLoading from '@/components/loaders/useAsyncLoading';

export default function UploadFile({
	onUpload,
	multiple,
}: {
	onUpload: (files: File[], videoDuration?: number) => Promise<void>;
	multiple?: boolean;
}) {
	const [loading, onChangeLoading] = useAsyncLoading();

	const getVideoDuration = (file: File) =>
		new Promise<number>((resolve) => {
			const video = document.createElement('video');
			const url = URL.createObjectURL(file);
			video.preload = 'metadata';
			video.onloadedmetadata = () => {
				URL.revokeObjectURL(url);
				resolve(video.duration);
			};
			video.onerror = () => {
				URL.revokeObjectURL(url);
				resolve(undefined);
			};
			video.src = url;
		});

	return (
		<Button component='label' variant='contained' loading={loading}>
			Upload Image/Video
			<input
				hidden
				type='file'
				accept='.json, image/*, video/*'
				multiple={multiple}
				onChange={onChangeLoading(async (e) => {
					const files = e.target.files;
					if (!files?.length) throw Error('No File Uploaded');

					const selectedFiles = multiple ? Array.from(files) : [files[0]];
					const videoFile = selectedFiles.find((file) => file.type.startsWith('video/'));
					await onUpload(
						selectedFiles,
						videoFile ? await getVideoDuration(videoFile) : undefined,
					);
					e.target.value = '';
				})}
			/>
		</Button>
	);
}
