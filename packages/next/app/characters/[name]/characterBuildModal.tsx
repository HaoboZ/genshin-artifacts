import {
	ArrowDownward as ArrowDownwardIcon,
	ArrowUpward as ArrowUpwardIcon,
} from '@mui/icons-material';
import {
	Autocomplete,
	Button,
	Chip,
	DialogActions,
	DialogContent,
	DialogTitle,
	Grid,
	IconButton,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import { useState } from 'react';

import { artifactSetsInfo } from '@/api/artifacts';
import { artifactSlotStats, statName, subStats } from '@/api/stats';
import { weaponsInfo } from '@/api/weapons';
import Sortable from '@/components/sortable';
import DialogWrapper from '@/providers/modal/dialogWrapper';
import useModalControls from '@/providers/modal/useModalControls';
import { useAppDispatch } from '@/store/hooks';
import { buildsActions } from '@/store/reducers/buildsReducer';
import { type Build, type BuildOverride } from '@/types/data';
import { type ArtifactSetKey, type StatKey, type WeaponKey } from '@/types/good';

type BuildFormValues = {
	role: string;
	weapon: WeaponKey[][];
	artifact: ArtifactSetKey[][];
	mainStat: Record<MainStatSlot, StatKey[]>;
	subStat: StatKey[][];
};

type MainStatSlot = 'sands' | 'goblet' | 'circlet';

function flatten<T>(values: (T | T[])[]): T[] {
	return values.flatMap((value) => (Array.isArray(value) ? value : [value])) as T[];
}

function toGroups<T>(values: (T | T[])[]): T[][] {
	return values.map((value) => (Array.isArray(value) ? value : [value])) as T[][];
}

function fromGroups<T>(groups: T[][]): (T | T[])[] {
	return groups
		.filter((group) => group.length)
		.map((group) => (group.length === 1 ? group[0] : group));
}

function PriorityGroupField<T extends string>({
	label,
	groups,
	options,
	getOptionLabel,
	onChange,
	sortable = false,
}: {
	label: string;
	groups: T[][];
	options: T[];
	getOptionLabel: (option: T) => string;
	onChange: (groups: T[][]) => void;
	sortable?: boolean;
}) {
	const updateGroup = (index: number, group: T[]) =>
		onChange(groups.map((current, currentIndex) => (currentIndex === index ? group : current)));

	const moveGroup = (index: number, offset: number) => {
		const nextIndex = index + offset;
		if (nextIndex < 0 || nextIndex >= groups.length) return;
		const updated = [...groups];
		[updated[index], updated[nextIndex]] = [updated[nextIndex], updated[index]];
		onChange(updated);
	};

	return (
		<Stack spacing={0.5}>
			<Typography variant='subtitle2'>{label} Priority</Typography>
			{groups.map((group, index) => (
				<Stack key={index} direction='row' spacing={0.25} sx={{ alignItems: 'center' }}>
					<Typography variant='body2' sx={{ minWidth: 2, textAlign: 'center' }}>
						{index + 1}
					</Typography>
					<Autocomplete
						multiple
						fullWidth
						size='small'
						options={options}
						value={group}
						getOptionLabel={getOptionLabel}
						filterSelectedOptions
						onChange={(_, value) => updateGroup(index, value)}
						renderValue={
							sortable
								? (selected, getItemProps) => (
										<Sortable
											items={selected}
											setItems={(items) => updateGroup(index, items)}
											renderItem={(item, containerProps, handleProps) => {
												const { key, ...itemProps } = getItemProps({
													index: selected.indexOf(item),
												});
												return (
													<Chip
														key={key}
														label={getOptionLabel(item)}
														{...containerProps}
														{...itemProps}
														{...handleProps}
													/>
												);
											}}
										/>
									)
								: undefined
						}
						renderInput={(params) => <TextField {...params} />}
					/>
					<Stack direction='row'>
						<IconButton
							aria-label={`Move ${label} tier ${index + 1} up`}
							size='small'
							sx={{ p: 0.25 }}
							disabled={index === 0}
							onClick={() => moveGroup(index, -1)}>
							<ArrowUpwardIcon fontSize='small' />
						</IconButton>
						<IconButton
							aria-label={`Move ${label} tier ${index + 1} down`}
							size='small'
							sx={{ p: 0.25 }}
							disabled={index === groups.length - 1}
							onClick={() => moveGroup(index, 1)}>
							<ArrowDownwardIcon fontSize='small' />
						</IconButton>
					</Stack>
					<Button
						color='error'
						size='small'
						onClick={() =>
							onChange(groups.filter((_, currentIndex) => currentIndex !== index))
						}>
						Remove
					</Button>
				</Stack>
			))}
			<Button
				size='small'
				onClick={() => onChange([...groups, []])}
				sx={{ alignSelf: 'flex-start' }}>
				Add {label} Tier
			</Button>
		</Stack>
	);
}

function getFormValues(build: Build): BuildFormValues {
	return {
		role: build.role,
		weapon: toGroups(build.weapon),
		artifact: toGroups(build.artifact),
		mainStat: {
			sands: flatten([build.mainStat.sands]),
			goblet: flatten([build.mainStat.goblet]),
			circlet: flatten([build.mainStat.circlet]),
		},
		subStat: toGroups(build.subStat),
	};
}

export default function CharacterBuildModal({ build }: { build: Build }) {
	const dispatch = useAppDispatch();
	const { closeModal } = useModalControls();
	const [values, setValues] = useState(() => getFormValues(build));
	const weapons = Object.keys(weaponsInfo) as WeaponKey[];
	const artifactSets = Object.keys(artifactSetsInfo) as ArtifactSetKey[];

	const statField = (slot: MainStatSlot, label: string) => (
		<Grid size={{ xs: 12, sm: 6 }}>
			<Autocomplete
				multiple
				options={[
					...artifactSlotStats[slot].stats,
					...(slot === 'circlet' ? (['critRD_'] as StatKey[]) : []),
				]}
				value={values.mainStat[slot]}
				getOptionLabel={(key) => statName[key]}
				onChange={(_, mainStat) =>
					setValues((previous) => ({
						...previous,
						mainStat: { ...previous.mainStat, [slot]: mainStat },
					}))
				}
				renderInput={(params) => <TextField {...params} label={label} />}
			/>
		</Grid>
	);

	return (
		<DialogWrapper>
			<DialogTitle>Edit Build: {build.role}</DialogTitle>
			<DialogContent>
				<Stack spacing={1} sx={{ pt: 1 }}>
					<TextField
						label='Role'
						value={values.role}
						onChange={(event) =>
							setValues((previous) => ({ ...previous, role: event.target.value }))
						}
					/>
					<PriorityGroupField
						label='Weapon'
						groups={values.weapon}
						options={weapons}
						getOptionLabel={(key) => weaponsInfo[key]?.name ?? key}
						sortable
						onChange={(weapon) => setValues((previous) => ({ ...previous, weapon }))}
					/>
					<PriorityGroupField
						label='Artifact Set'
						groups={values.artifact}
						options={artifactSets}
						getOptionLabel={(key) => artifactSetsInfo[key]?.name ?? key}
						sortable
						onChange={(artifact) => setValues((previous) => ({ ...previous, artifact }))}
					/>
					<Grid container spacing={1}>
						{statField('sands', 'Sands Main Stats')}
						{statField('goblet', 'Goblet Main Stats')}
						{statField('circlet', 'Circlet Main Stats')}
					</Grid>
					<PriorityGroupField
						label='Substat'
						groups={values.subStat}
						options={[...subStats, 'critRD_']}
						getOptionLabel={(key) => statName[key]}
						onChange={(subStat) => setValues((previous) => ({ ...previous, subStat }))}
					/>
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button onClick={closeModal}>Cancel</Button>
				<Button
					variant='contained'
					disabled={!values.role.trim()}
					onClick={() => {
						const override: BuildOverride = {
							role: values.role.trim(),
							weapon: fromGroups(values.weapon),
							artifact: fromGroups(values.artifact),
							mainStat: values.mainStat,
							subStat: fromGroups(values.subStat),
						};
						dispatch(
							buildsActions.editBuild({
								key: build.key,
								buildIndex: build.buildIndex ?? 0,
								override,
							}),
						);
						closeModal();
					}}>
					Save
				</Button>
			</DialogActions>
		</DialogWrapper>
	);
}
