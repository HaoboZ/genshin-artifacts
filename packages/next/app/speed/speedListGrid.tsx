'use client';

import { Chip, Stack } from '@mui/material';
import {
	DataGrid,
	type GridColDef,
	type GridPaginationModel,
	type GridSortModel,
} from '@mui/x-data-grid';
import { useMemo } from 'react';

import { charactersInfo } from '@/app/api/characters';

import { type PaginatedSpeedResponse } from './types';

type SpeedRow = PaginatedSpeedResponse['items'][number];

export default function SpeedListGrid({
	data,
	isAdmin,
	selectedIds,
	onSelectionChange,
	paginationModel,
	onPaginationModelChange,
	sortModel,
	onSortModelChange,
	onRowClick,
}: {
	data: PaginatedSpeedResponse;
	isAdmin: boolean;
	selectedIds: string[];
	onSelectionChange: (ids: string[]) => void;
	paginationModel: GridPaginationModel;
	onPaginationModelChange: (model: GridPaginationModel) => void;
	sortModel: GridSortModel;
	onSortModelChange: (model: GridSortModel) => void;
	onRowClick: (id: string) => void;
}) {
	const columns = useMemo<GridColDef<SpeedRow>[]>(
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
				? [
						{ field: 'id', headerName: 'ID', flex: 1, minWidth: 100, sortable: true },
						{ field: 'owner', headerName: 'Owner', flex: 1, minWidth: 100, sortable: true },
					]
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
				onSelectionChange(Array.from(model.ids).slice(0, 4).map(String));
			}}
			paginationMode='server'
			sortingMode='server'
			pageSizeOptions={[10, 25, 50, 100]}
			paginationModel={paginationModel}
			onPaginationModelChange={onPaginationModelChange}
			sortModel={sortModel}
			onSortModelChange={onSortModelChange}
			onRowClick={({ row }) => onRowClick(row.id)}
			sx={{ 'border': 0, '.MuiDataGrid-row:hover': { cursor: 'pointer' } }}
		/>
	);
}
