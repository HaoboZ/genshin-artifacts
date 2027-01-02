'use client';

import { Delete as DeleteIcon, Tune as TuneIcon } from '@mui/icons-material';
import { Button, Container, Grid, Paper, Stack, Typography } from '@mui/material';
import { kebabCase } from 'change-case';
import { useRouter } from 'next/navigation';
import { useSnackbar } from 'notistack';
import { Fragment, useRef } from 'react';

import { charactersInfo } from '@/app/api/characters';
import CharacterImage from '@/app/characters/characterImage';
import AsyncButton from '@/components/loaders/asyncButton';
import PageBack from '@/components/page/pageBack';
import VideoFileSize from '@/components/videoFileSize';
import VideoPlayer from '@/components/videoPlayer';
import { obscureEmail } from '@/helpers/obscureEmail';
import reportError from '@/helpers/reportError';
import { useModal } from '@/providers/modal';
import dynamicModal from '@/providers/modal/dynamicModal';

import { changeSpeedId, deleteSpeed } from '../actions';
import { resolveSpeedVideoUrl } from '../fetchSpeedData';
import { type SpeedData } from '../types';

const EditSpeedDataModal = dynamicModal(() => import('../editSpeedDataModal'));
const AddSpeedDataModal = dynamicModal(() => import('../addSpeedDataModal'));

export default function SpeedDetail({
	speedData,
	canManage,
	isAdmin,
}: {
	speedData: SpeedData;
	canManage: boolean;
	isAdmin: boolean;
}) {
	const router = useRouter();
	const { showModal } = useModal();
	const { enqueueSnackbar } = useSnackbar();

	const videoRef = useRef<HTMLVideoElement>(null);

	const videoUrl = resolveSpeedVideoUrl(speedData.video);

	return (
		<Container sx={{ pb: 2 }}>
			<Stack spacing={1}>
				<Stack
					direction='row'
					spacing={1}
					component={Paper}
					sx={{ p: 1, alignItems: 'center', flexWrap: 'wrap' }}>
					<PageBack button>Back</PageBack>
					{canManage ? (
						<Fragment>
							<AsyncButton
								variant='contained'
								startIcon={<TuneIcon />}
								onClick={() => showModal(EditSpeedDataModal, { props: { speedData } })}>
								Edit
							</AsyncButton>
							{isAdmin && (
								<AsyncButton
									variant='outlined'
									onClick={async () => {
										const characterNames = speedData.characters
											.map(
												(key: keyof typeof charactersInfo) =>
													charactersInfo[key]?.name ?? key,
											)
											.join(' ');
										const defaultId =
											kebabCase(
												[characterNames, speedData.name].filter(Boolean).join(' '),
											) || speedData.id;
										const input = window.prompt('Enter the new ID', defaultId);
										if (input === null) return;
										const newId = kebabCase(input.trim());
										if (!newId || newId === speedData.id) return;
										try {
											const updatedId = await changeSpeedId(speedData.id, newId);
											enqueueSnackbar('ID changed', { variant: 'success' });
											router.replace(`/speed/${updatedId}`);
										} catch (error) {
											reportError(error, enqueueSnackbar);
										}
									}}>
									Change ID
								</AsyncButton>
							)}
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
					) : (
						<Button
							variant='contained'
							onClick={() => {
								showModal(AddSpeedDataModal, {
									props: {
										initialValues: {
											name: speedData.name,
											characters: speedData.characters,
										},
									},
								});
							}}>
							Improve this
						</Button>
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
							<Typography>
								{speedData.maxVelocity ? `${speedData.maxVelocity} m/s` : '-'}
							</Typography>
						</Grid>
						{speedData.owner && (
							<Grid size={12}>
								<Typography variant='caption'>Owner</Typography>
								<Typography>
									{canManage ? speedData.owner : obscureEmail(speedData.owner)}
								</Typography>
							</Grid>
						)}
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
			</Stack>
		</Container>
	);
}
