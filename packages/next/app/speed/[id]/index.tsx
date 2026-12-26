'use client';

import { Delete as DeleteIcon, Tune as TuneIcon, Upload as UploadIcon } from '@mui/icons-material';
import { Button, Container, Grid, Paper, Stack, Typography } from '@mui/material';
import { useRouter } from 'next/navigation';
import { useSnackbar } from 'notistack';
import { Fragment, useRef } from 'react';

import { charactersInfo } from '@/app/api/characters';
import CharacterImage from '@/app/characters/characterImage';
import AsyncButton from '@/components/loaders/asyncButton';
import useAsyncLoading from '@/components/loaders/useAsyncLoading';
import PageBack from '@/components/page/pageBack';
import VideoPlayer from '@/components/videoPlayer';
import reportError from '@/helpers/reportError';
import { useModal } from '@/providers/modal';
import dynamicModal from '@/providers/modal/dynamicModal';

import { deleteSpeed } from '../actions';
import { resolveSpeedVideoUrl } from '../fetchSpeedData';
import { type SpeedData } from '../types';
import { uploadSpeedVideo } from '../uploadSpeedVideo';

const EditSpeedDataModal = dynamicModal(() => import('../editSpeedDataModal'));

export default function SpeedDetail({
	speedData,
	canManage,
}: {
	speedData: SpeedData;
	canManage: boolean;
}) {
	const router = useRouter();
	const { showModal } = useModal();
	const { enqueueSnackbar } = useSnackbar();

	const videoRef = useRef<HTMLVideoElement>(null);

	const [uploading, withUploadLoading] = useAsyncLoading();

	const videoUrl = resolveSpeedVideoUrl(speedData.video);

	return (
		<Container sx={{ pb: 2 }}>
			<Stack spacing={1}>
				<Stack
					direction='row'
					spacing={1}
					component={Paper}
					sx={{ p: 1, alignItems: 'center', flexWrap: 'wrap' }}>
					<PageBack backButton />
					{canManage && (
						<Fragment>
							<AsyncButton
								variant='contained'
								sx={{ minWidth: 'unset' }}
								onClick={() => showModal(EditSpeedDataModal, { props: { speedData } })}>
								<TuneIcon />
							</AsyncButton>
							<Button
								component='label'
								variant='contained'
								startIcon={<UploadIcon />}
								loading={uploading}>
								Upload Video
								<input
									hidden
									type='file'
									accept='video/*'
									onChange={withUploadLoading(async (e) => {
										const file = e.target.files?.[0];
										if (!file) throw Error('No video file selected');
										try {
											await uploadSpeedVideo(speedData.id, file);
											enqueueSnackbar('Video uploaded', { variant: 'success' });
											router.refresh();
										} catch (error) {
											reportError(error, enqueueSnackbar);
										} finally {
											e.target.value = '';
										}
									})}
								/>
							</Button>
							<AsyncButton
								variant='outlined'
								color='error'
								startIcon={<DeleteIcon />}
								onClick={async () => {
									if (!confirm(`Delete this speed entry?`)) return;
									try {
										await deleteSpeed(speedData.id);
										router.push('/speed');
										router.refresh();
									} catch (error) {
										reportError(error, enqueueSnackbar);
									}
								}}>
								Delete
							</AsyncButton>
						</Fragment>
					)}
				</Stack>
				<Paper sx={{ p: 2 }}>
					<Grid container spacing={1}>
						<Grid size={12}>
							<Stack direction='row' spacing={0.5}>
								{speedData.characters.map((key) => {
									const character = charactersInfo[key as keyof typeof charactersInfo];
									return character ? (
										<CharacterImage key={key} character={character} size={50} />
									) : null;
								})}
							</Stack>
						</Grid>
						{speedData.name && (
							<Grid size={12}>
								<Typography variant='h6'>{speedData.name}</Typography>
							</Grid>
						)}
						<Grid size={4}>
							<Typography variant='caption'>Distance</Typography>
							<Typography>{speedData.distance ?? '-'} m</Typography>
						</Grid>
						<Grid size={4}>
							<Typography variant='caption'>Velocity</Typography>
							<Typography>{speedData.velocity ?? '-'} m/s</Typography>
						</Grid>
						<Grid size={4}>
							<Typography variant='caption'>Max Velocity</Typography>
							<Typography>{speedData.maxVelocity ?? '-'} m/s</Typography>
						</Grid>
						{speedData.notes && (
							<Stack spacing={0.5}>
								<Typography variant='caption'>Notes</Typography>
								<Typography sx={{ whiteSpace: 'pre-wrap' }}>{speedData.notes}</Typography>
							</Stack>
						)}
					</Grid>
				</Paper>
				<Paper sx={{ p: 2 }}>
					{videoUrl ? (
						<VideoPlayer ref={videoRef} src={videoUrl} />
					) : (
						<Typography>No video uploaded.</Typography>
					)}
				</Paper>
			</Stack>
		</Container>
	);
}
