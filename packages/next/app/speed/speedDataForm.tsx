'use client';

import { HelpOutlined as HelpOutlineIcon } from '@mui/icons-material';
import {
	Box,
	Button,
	DialogActions,
	DialogContent,
	FormControl,
	FormLabel,
	Grid,
	IconButton,
	TextField,
	Tooltip,
	Typography,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { FormProvider, type SubmitHandler, useForm, useWatch } from 'react-hook-form';
import { sortBy } from 'remeda';

import { charactersInfo } from '@/app/api/characters';
import AutocompleteField from '@/components/form/autocompleteField';
import InputField from '@/components/form/inputField';
import NumberSpinnerField from '@/components/form/numberSpinnerField';
import { type VideoEncodingResult } from '@/components/videoEncoding/encodeVideo';
import { formatFileSize } from '@/helpers/formatFileSize';
import reportError from '@/helpers/reportError';
import { useModal } from '@/providers/modal';
import dynamicModal from '@/providers/modal/dynamicModal';

import { createSpeed, updateSpeed } from './actions';
import { resolveSpeedVideoUrl } from './fetchSpeedData';
import { extractSpeedMeasurements } from './speedOcr';
import SpeedRecordingModal from './speedRecordingModal';
import { type SpeedData } from './types';
import { uploadSpeedVideo } from './uploadSpeedVideo';

const VideoEncodingModal = dynamicModal(
	() => import('@/components/videoEncoding/videoEncodingModal'),
);

export type SpeedDataFormValues = {
	name: string;
	characters: string[];
	distance: string;
	velocity: string;
	maxVelocity: string;
	offset: number;
	notes: string;
	file?: File;
};

export default function SpeedDataForm({
	initialValues,
	onSubmit,
}: {
	initialValues?: Partial<SpeedData>;
	onSubmit?: SubmitHandler<SpeedData>;
}) {
	const { enqueueSnackbar } = useSnackbar();
	const { showModal } = useModal();

	const defaultValues = useMemo<SpeedDataFormValues>(
		() => ({
			name: initialValues?.name ?? '',
			characters: initialValues?.characters ?? [],
			distance: initialValues?.distance !== undefined ? String(initialValues.distance) : '',
			velocity: initialValues?.velocity !== undefined ? String(initialValues.velocity) : '',
			maxVelocity:
				initialValues?.maxVelocity !== undefined ? String(initialValues.maxVelocity) : '',
			offset: initialValues?.offset ?? 0,
			notes: initialValues?.notes ?? '',
			file: undefined,
		}),
		[initialValues],
	);

	const methods = useForm<SpeedDataFormValues>({ defaultValues });
	const { control, setValue, handleSubmit, formState } = methods;
	const [file, offset, characters] = useWatch({ control, name: ['file', 'offset', 'characters'] });
	const videoRef = useRef<HTMLVideoElement>(null);

	const [createdSpeedId, setCreatedSpeedId] = useState('');
	const [isEncoding, setIsEncoding] = useState(false);

	const previewUrl = useMemo(
		() =>
			file
				? URL.createObjectURL(file)
				: initialValues?.video
					? (resolveSpeedVideoUrl(initialValues.video) ?? '')
					: '',
		[file, initialValues?.video],
	);

	useEffect(
		() => () => {
			if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
		},
		[previewUrl],
	);

	useEffect(() => {
		const video = videoRef.current;
		if (!video || !previewUrl) return;
		const seekToOffset = () => {
			video.currentTime = offset / 1000;
		};
		if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
			seekToOffset();
			return;
		}
		video.addEventListener('loadedmetadata', seekToOffset, { once: true });
		return () => video.removeEventListener('loadedmetadata', seekToOffset);
	}, [offset, previewUrl]);

	const characterOptions = useMemo(
		() =>
			sortBy(
				Object.values(charactersInfo).map((c) => c.key),
				(key) => charactersInfo[key].name,
			),
		[],
	);

	return (
		<FormProvider {...methods}>
			<form
				onSubmit={handleSubmit(async (values) => {
					if (isEncoding) return;
					try {
						let id = initialValues?.id ?? createdSpeedId;

						const distance = +values.distance;
						const velocity = +values.velocity;
						const maxVelocity = +values.maxVelocity;
						if (!Number.isFinite(distance)) throw Error('Invalid Distance');
						if (!Number.isFinite(velocity)) throw Error('Invalid Velocity');
						if (!Number.isFinite(maxVelocity)) throw Error('Invalid Max Velocity');

						const sortedCharacters = values.characters.toSorted((a, b) => a.localeCompare(b));

						const updated = {
							name: values.name,
							characters: sortedCharacters,
							distance,
							velocity,
							maxVelocity,
							offset: values.offset,
							notes: values.notes,
						};
						let speedData: SpeedData;
						if (!id) {
							speedData = await createSpeed(updated);
							id = speedData.id;
							setCreatedSpeedId(speedData.id);
						} else {
							await updateSpeed({ ...updated, id });
							speedData = { ...updated, id, video: initialValues?.video };
						}
						if (values.file) {
							speedData.video = await uploadSpeedVideo(id, values.file);
						}
						await onSubmit?.(speedData);
					} catch (error) {
						reportError(error, enqueueSnackbar);
					}
				})}>
				<DialogContent>
					<Grid container spacing={1.5} sx={{ pt: 1 }}>
						<Grid size={{ xs: 12, sm: 6 }}>
							<AutocompleteField<SpeedDataFormValues, string, true>
								name='characters'
								multiple
								disableCloseOnSelect
								options={characterOptions}
								getOptionDisabled={(key) =>
									characters.length >= 4 && !characters.includes(key)
								}
								getOptionLabel={(key) =>
									charactersInfo[key as keyof typeof charactersInfo]?.name ?? key
								}
								filterSelectedOptions
								renderInput={(params) => (
									<FormControl>
										<FormLabel>Characters</FormLabel>
										<TextField {...params} />
									</FormControl>
								)}
							/>
						</Grid>
						<Grid size={{ xs: 12, sm: 6 }}>
							<InputField name='name' label='Name' />
						</Grid>
						<Grid size={12}>
							<FormControl fullWidth>
								<FormLabel sx={{ display: 'inline-flex', alignItems: 'center' }}>
									Upload Video
									<IconButton
										type='button'
										size='small'
										color='inherit'
										onClick={() => showModal(SpeedRecordingModal)}>
										<HelpOutlineIcon fontSize='small' />
									</IconButton>
								</FormLabel>
								<TextField
									type='file'
									disabled={isEncoding}
									slotProps={{ htmlInput: { accept: 'video/*' } }}
									onChange={async (e: ChangeEvent<HTMLInputElement>) => {
										const selectedFile = e.target.files?.[0];
										e.target.value = '';
										if (!selectedFile) return;

									setIsEncoding(true);

									showModal(VideoEncodingModal, {
										props: {
											file: selectedFile,
													onComplete: (result: VideoEncodingResult) => {
														setIsEncoding(false);
														setValue('file', result.file);
													},
											onError: () => {
												setIsEncoding(false);
											},
										},
									});

										try {
											const measurements = await extractSpeedMeasurements(selectedFile);
											if (measurements.distance !== undefined)
												setValue('distance', String(measurements.distance));
											if (measurements.velocity !== undefined)
												setValue('velocity', String(measurements.velocity));
											if (measurements.maxVelocity !== undefined)
												setValue('maxVelocity', String(measurements.maxVelocity));
										} catch (error) {
											reportError(error, enqueueSnackbar);
										}
									}}
								/>
								{file && (
									<Typography variant='caption' color='text.secondary'>
										{file.name} — {formatFileSize(file.size)}
									</Typography>
								)}
							</FormControl>
						</Grid>
						{previewUrl && (
							<Grid size={12}>
								<video
									ref={videoRef}
									controls
									src={previewUrl}
									style={{ width: '100%', maxHeight: 360 }}
								/>
							</Grid>
						)}
						<Grid size={6}>
							<NumberSpinnerField
								name='offset'
								label={
									<Box
										component='span'
										sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
										Timer Start Offset (ms)
										<Tooltip title='Set this for when the timer begins (character switching).'>
											<HelpOutlineIcon fontSize='small' sx={{ cursor: 'help' }} />
										</Tooltip>
									</Box>
								}
								min={0}
								max={5000}
								step={10}
							/>
						</Grid>
						<Grid size={6}>
							<InputField name='distance' label='Distance (m)' type='number' />
						</Grid>
						<Grid size={6}>
							<InputField name='velocity' label='Velocity (m/s)' type='number' />
						</Grid>
						<Grid size={6}>
							<InputField name='maxVelocity' label='Max Velocity (m/s)' type='number' />
						</Grid>
						<Grid size={12}>
							<InputField name='notes' label='Notes' multiline minRows={2} />
						</Grid>
					</Grid>
				</DialogContent>
				<DialogActions>
					<Button
						type='submit'
						variant='contained'
						loading={formState.isSubmitting}
						disabled={isEncoding}>
						Submit
					</Button>
				</DialogActions>
			</form>
		</FormProvider>
	);
}
