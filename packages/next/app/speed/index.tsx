'use client';

import { Add as AddIcon, HelpOutlined as HelpOutlineIcon } from '@mui/icons-material';
import {
	Button,
	Chip,
	Container,
	Paper,
	Stack,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material';
import {
	DataGrid,
	type GridColDef,
	type GridPaginationModel,
	type GridSortModel,
} from '@mui/x-data-grid';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { charactersInfo } from '@/app/api/characters';
import FormattedTextField from '@/components/formattedTextField';
import { useModal } from '@/providers/modal';
import dynamicModal from '@/providers/modal/dynamicModal';

import { type CharacterCountFilter, type PaginatedSpeedResponse, type SpeedSortKey } from './types';

const AddSpeedDataModal = dynamicModal(() => import('./addSpeedDataModal'));
const RecordingHelpModal = dynamicModal(() => import('././recordingHelpModal'));

export default function SpeedList({
	data,
	search: initialSearch,
	characterCount,
	sortBy,
	sortDir,
	isSignedIn,
	isAdmin,
	showHelp,
}: {
	data: PaginatedSpeedResponse;
	search: string;
	characterCount: CharacterCountFilter;
	sortBy: SpeedSortKey;
	sortDir: 'asc' | 'desc';
	isSignedIn: boolean;
	isAdmin: boolean;
	showHelp: boolean;
}) {
	const router = useRouter();
	const { showModal } = useModal();

	const [searchInput, setSearchInput] = useState(initialSearch);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);

	useEffect(() => {
		if (!showHelp) return;
		showModal(RecordingHelpModal, { id: 'help' });
		updateQuery({});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [showHelp]);

	useEffect(() => {
		setSearchInput(initialSearch);
	}, [initialSearch]);

	const updateQuery = (next: {
		search?: string;
		characterCount?: CharacterCountFilter;
		page?: number;
		pageSize?: number;
		sortBy?: SpeedSortKey;
		sortDir?: 'asc' | 'desc';
	}) => {
		const params = new URLSearchParams();
		const q = next.search ?? initialSearch;
		const cc = next.characterCount ?? characterCount;
		const p = next.page ?? data.page;
		const ps = next.pageSize ?? data.pageSize;
		const sb = next.sortBy ?? sortBy;
		const sd = next.sortDir ?? sortDir;

		if (q.trim()) params.set('search', q.trim());
		if (cc !== 'all') params.set('character_count', cc);
		if (p > 0) params.set('page', String(p));
		if (ps !== 25) params.set('page_size', String(ps));
		if (sb !== 'velocity') params.set('sort_by', sb);
		if (sd !== 'desc') params.set('sort_dir', sd);

		const qs = params.toString();
		router.replace(qs ? `/speed?${qs}` : '/speed');
	};

	useEffect(() => {
		const trimmed = searchInput.trim();
		if (trimmed === initialSearch.trim()) return;
		const timer = setTimeout(() => {
			updateQuery({ search: trimmed, page: 0 });
		}, 300);
		return () => clearTimeout(timer);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [searchInput]);

	const handleSortModelChange = (model: GridSortModel) => {
		if (!model.length || !model[0].sort) {
			updateQuery({ sortBy: 'velocity', sortDir: 'desc', page: 0 });
			return;
		}
		updateQuery({
			sortBy: model[0].field as SpeedSortKey,
			sortDir: model[0].sort,
			page: 0,
		});
	};

	const handlePaginationModelChange = (model: GridPaginationModel) => {
		updateQuery({ page: model.page, pageSize: model.pageSize });
	};

	const paginationModel = useMemo<GridPaginationModel>(
		() => ({ page: data.page, pageSize: data.pageSize }),
		[data.page, data.pageSize],
	);

	const sortModel = useMemo<GridSortModel>(
		() => [{ field: sortBy, sort: sortDir }],
		[sortBy, sortDir],
	);

	const columns = useMemo<GridColDef<PaginatedSpeedResponse['items'][number]>[]>(
		() => [
			{
				field: 'characters',
				headerName: 'Characters',
				flex: 2,
				minWidth: 200,
				sortable: true,
				renderCell: ({ row }) => (
					<Stack
						direction='row'
						spacing={0.5}
						sx={{ alignItems: 'center', height: '100%', overflow: 'hidden' }}>
						{row.characters?.map((key) => (
							<Chip
								key={key}
								size='small'
								label={charactersInfo[key as keyof typeof charactersInfo]?.name ?? key}
							/>
						))}
					</Stack>
				),
			},
			{ field: 'name', headerName: 'Name', flex: 1.5, minWidth: 160, sortable: true },
			...(isAdmin
				? [{ field: 'owner', headerName: 'Owner', flex: 1, minWidth: 100, sortable: true }]
				: []),
			{
				field: 'distance',
				headerName: 'Dist (m)',
				width: 90,
				type: 'number',
				sortable: true,
			},
			{
				field: 'velocity',
				headerName: 'Vel (m/s)',
				width: 120,
				type: 'number',
				sortable: true,
			},
			{
				field: 'max_velocity',
				headerName: 'Max V (m/s)',
				width: 110,
				type: 'number',
				sortable: true,
				valueGetter: (_, row) => row.maxVelocity,
				renderCell: ({ row }) => (row.maxVelocity ? row.maxVelocity : '-'),
			},
			{ field: 'notes', headerName: 'Notes', flex: 1.5, minWidth: 160, sortable: true },
		],
		[isAdmin],
	);

	return (
		<Container sx={{ pb: 2 }}>
			<Stack
				direction='row'
				spacing={1}
				useFlexGap
				component={Paper}
				sx={{ p: 1, mb: 1, alignItems: 'center', flexWrap: 'wrap' }}>
				<Button
					variant='contained'
					startIcon={<AddIcon />}
					onClick={() => showModal(AddSpeedDataModal)}>
					Add Speed
				</Button>
				<Button
					variant='outlined'
					startIcon={<HelpOutlineIcon />}
					onClick={() => showModal(RecordingHelpModal)}>
					Help
				</Button>
				<FormattedTextField
					fullWidth={false}
					size='small'
					label='Search'
					placeholder='Name, Characters, Notes'
					value={searchInput}
					onChange={(e) => setSearchInput(e.target.value)}
					sx={{ minWidth: 300, maxWidth: '100%' }}
				/>
				<Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
					<Typography>Characters:</Typography>
					<ToggleButtonGroup
						exclusive
						size='small'
						value={characterCount}
						onChange={(_, newValue: CharacterCountFilter | null) => {
							if (newValue) updateQuery({ characterCount: newValue, page: 0 });
						}}>
						<ToggleButton value='all'>All</ToggleButton>
						<ToggleButton value='single'>Single</ToggleButton>
						<ToggleButton value='multi'>Multi</ToggleButton>
						{isAdmin ? (
							<ToggleButton value='duplicates'>Duplicates</ToggleButton>
						) : (
							isSignedIn && <ToggleButton value='mine'>Mine</ToggleButton>
						)}
					</ToggleButtonGroup>
				</Stack>
				<Button
					variant='outlined'
					disabled={selectedIds.length < 2}
					onClick={() => router.push(`/speed/${selectedIds.join('/')}`)}>
					Compare
				</Button>
			</Stack>
			<DataGrid
				rows={data.items}
				rowCount={data.total}
				columns={columns}
				density='compact'
				checkboxSelection
				disableRowSelectionExcludeModel
				disableRowSelectionOnClick
				keepNonExistentRowsSelected
				isRowSelectable={({ id }) => selectedIds.includes(String(id)) || selectedIds.length < 4}
				rowSelectionModel={{ type: 'include', ids: new Set(selectedIds) }}
				onRowSelectionModelChange={(model) => {
					setSelectedIds(Array.from(model.ids).slice(0, 4).map(String));
				}}
				paginationMode='server'
				sortingMode='server'
				pageSizeOptions={[10, 25, 50, 100]}
				paginationModel={paginationModel}
				onPaginationModelChange={handlePaginationModelChange}
				sortModel={sortModel}
				onSortModelChange={handleSortModelChange}
				onRowClick={({ row }) => router.push(`/speed/${row.id}`)}
				sx={{ 'border': 0, '.MuiDataGrid-row:hover': { cursor: 'pointer' } }}
			/>
		</Container>
	);
}
