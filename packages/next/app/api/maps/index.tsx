'use client';

import { Add as AddIcon, Delete as DeleteIcon, Edit as EditIcon } from '@mui/icons-material';
import {
	Button,
	Container,
	FormControlLabel,
	IconButton,
	Paper,
	Stack,
	Switch,
} from '@mui/material';
import { DataGrid, type GridPaginationModel, type GridSortModel } from '@mui/x-data-grid';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import FormattedTextField from '@/components/formattedTextField';
import { useModal } from '@/providers/modal';
import dynamicModal from '@/providers/modal/dynamicModal';

import { type MapSortKey, type PaginatedMapsResponse } from '../routes/types';
import { deleteMap } from './actions';
import { mapColumns } from './columns';

const AddMapDataModal = dynamicModal(() => import('./addMapDataModal'));
const EditMapDataModal = dynamicModal(() => import('./editMapDataModal'));

export default function MapList({
	data,
	search: initialSearch,
	moraOnly,
	sortBy,
	sortDir,
}: {
	data: PaginatedMapsResponse;
	search: string;
	moraOnly: boolean;
	sortBy: MapSortKey;
	sortDir: 'asc' | 'desc';
}) {
	const router = useRouter();
	const { showModal } = useModal();

	const [searchInput, setSearchInput] = useState(initialSearch);

	useEffect(() => {
		setSearchInput(initialSearch);
	}, [initialSearch]);

	const updateQuery = (next: {
		search?: string;
		moraOnly?: boolean;
		page?: number;
		pageSize?: number;
		sortBy?: MapSortKey;
		sortDir?: 'asc' | 'desc';
	}) => {
		const params = new URLSearchParams();
		const q = next.search ?? initialSearch;
		const mo = next.moraOnly ?? moraOnly;
		const p = next.page ?? data.page;
		const ps = next.pageSize ?? data.pageSize;
		const sb = next.sortBy ?? sortBy;
		const sd = next.sortDir ?? sortDir;

		if (q.trim()) params.set('search', q.trim());
		if (mo) params.set('mora_only', 'true');
		if (p > 0) params.set('page', String(p));
		if (ps !== 25) params.set('page_size', String(ps));
		if (sb !== 'name') params.set('sort_by', sb);
		if (sd !== 'asc') params.set('sort_dir', sd);

		const qs = params.toString();
		router.replace(qs ? `/api/maps?${qs}` : '/api/maps');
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
			updateQuery({ sortBy: 'name', sortDir: 'asc', page: 0 });
			return;
		}
		updateQuery({
			sortBy: model[0].field as MapSortKey,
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

	const columns = useMemo(() => {
		return [
			...mapColumns,
			{
				field: 'actions',
				headerName: 'Actions',
				width: 100,
				sortable: false,
				filterable: false,
				renderCell: ({ row }) => (
					<Stack direction='row' spacing={0.5}>
						<IconButton
							size='small'
							onClick={(e) => {
								e.stopPropagation();
								showModal(EditMapDataModal, { props: { mapData: row } });
							}}>
							<EditIcon fontSize='small' />
						</IconButton>
						<IconButton
							size='small'
							onClick={async (e) => {
								e.stopPropagation();
								if (!confirm(`Delete map "${row.name}"?`)) return;
								await deleteMap(row.id);
								if (data.items.length === 1 && data.page > 0) {
									updateQuery({ page: data.page - 1 });
								} else {
									router.refresh();
								}
							}}>
							<DeleteIcon fontSize='small' color='error' />
						</IconButton>
					</Stack>
				),
			},
		];
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [data.page, data.items.length, initialSearch, moraOnly, sortBy, sortDir]);

	return (
		<Container sx={{ pb: 2 }}>
			<Stack
				direction='row'
				spacing={1}
				component={Paper}
				sx={{ p: 1, mb: 1, alignItems: 'center' }}>
				<Button
					variant='contained'
					startIcon={<AddIcon />}
					onClick={() => showModal(AddMapDataModal)}>
					Add Map
				</Button>
				<FormattedTextField
					fullWidth={false}
					size='small'
					label='Search'
					placeholder='Name, Location, Notes, Type'
					value={searchInput}
					onChange={(e) => setSearchInput(e.target.value)}
					sx={{ minWidth: 300 }}
				/>
				<FormControlLabel
					control={
						<Switch
							size='small'
							checked={moraOnly}
							onChange={(event) => updateQuery({ moraOnly: event.target.checked, page: 0 })}
						/>
					}
					label='Mora Only'
				/>
				<Button component={Link} href='/api/routes' variant='contained'>
					Routes
				</Button>
				<Button component={Link} href='/settings' variant='contained'>
					Settings
				</Button>
			</Stack>
			<DataGrid
				rows={data.items}
				rowCount={data.total}
				columns={columns}
				density='compact'
				paginationMode='server'
				sortingMode='server'
				pageSizeOptions={[10, 25, 50, 100]}
				paginationModel={paginationModel}
				onPaginationModelChange={handlePaginationModelChange}
				sortModel={sortModel}
				onSortModelChange={handleSortModelChange}
				onRowClick={({ row }) => router.push(`/api/maps/${row.id}`)}
				sx={{
					'border': 0,
					'.MuiDataGrid-row:hover': { cursor: 'pointer' },
					'.mora-match': { color: 'yellow' },
					'.no-video': { color: 'red' },
				}}
			/>
		</Container>
	);
}
