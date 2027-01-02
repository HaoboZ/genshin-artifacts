'use client';

import { Delete as DeleteIcon, Tune as TuneIcon } from '@mui/icons-material';
import { Button, ButtonGroup, Paper, Stack } from '@mui/material';
import { kebabCase } from 'change-case';
import { useRouter } from 'next/navigation';
import { useSnackbar } from 'notistack';

import { charactersInfo } from '@/app/api/characters';
import AsyncButton from '@/components/loaders/asyncButton';
import PageBack from '@/components/page/pageBack';
import reportError from '@/helpers/reportError';
import { useModal } from '@/providers/modal';
import dynamicModal from '@/providers/modal/dynamicModal';

import { changeSpeedId, deleteSpeed } from '../actions';
import { type SpeedData } from '../types';

const EditSpeedDataModal = dynamicModal(() => import('../editSpeedDataModal'));
const AddSpeedDataModal = dynamicModal(() => import('../addSpeedDataModal'));

export default function SpeedDetailActions({
	speedData,
	canManage,
	isAdmin,
	isSignedIn,
}: {
	speedData: SpeedData;
	canManage: boolean;
	isAdmin: boolean;
	isSignedIn: boolean;
}) {
	const router = useRouter();
	const { showModal } = useModal();
	const { enqueueSnackbar } = useSnackbar();

	return (
		<Stack
			direction='row'
			spacing={1}
			component={Paper}
			sx={{ p: 1, alignItems: 'center', flexWrap: 'wrap' }}>
			<PageBack button>Back</PageBack>
			{canManage ? (
				<ButtonGroup variant='outlined'>
					<AsyncButton
						variant='contained'
						startIcon={<TuneIcon />}
						onClick={() => showModal(EditSpeedDataModal, { props: { speedData } })}>
						Edit
					</AsyncButton>
					{isAdmin ? (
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
									kebabCase([characterNames, speedData.name].filter(Boolean).join(' ')) ||
									speedData.id;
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
					) : null}
					<AsyncButton
						variant='outlined'
						color='error'
						startIcon={<DeleteIcon />}
						onClick={async () => {
							if (!confirm('Delete this speed entry?')) return;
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
				</ButtonGroup>
			) : (
				<Button
					variant='contained'
					onClick={() => {
						if (!isSignedIn) {
							enqueueSnackbar('Sign in with Google in Settings.', { variant: 'info' });
							return;
						}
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
	);
}
