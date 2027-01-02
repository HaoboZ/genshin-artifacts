'use client';

import { Container, Stack } from '@mui/material';
import { type GridPaginationModel, type GridSortModel } from '@mui/x-data-grid';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { useModal } from '@/providers/modal';
import dynamicModal from '@/providers/modal/dynamicModal';

import SpeedListGrid from './speedListGrid';
import SpeedListToolbar from './speedListToolbar';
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

	return (
		<Container sx={{ pb: 2 }}>
			<Stack spacing={1}>
				<SpeedListToolbar
					searchInput={searchInput}
					onSearchChange={setSearchInput}
					characterCount={characterCount}
					isAdmin={isAdmin}
					isSignedIn={isSignedIn}
					selectedCount={selectedIds.length}
					onAdd={() => showModal(AddSpeedDataModal)}
					onHelp={() => showModal(RecordingHelpModal)}
					onCharacterCountChange={(value) => updateQuery({ characterCount: value, page: 0 })}
					onCompare={() => router.push(`/speed/${selectedIds.join('/')}`)}
				/>
				<SpeedListGrid
					data={data}
					isAdmin={isAdmin}
					selectedIds={selectedIds}
					onSelectionChange={setSelectedIds}
					paginationModel={paginationModel}
					onPaginationModelChange={handlePaginationModelChange}
					sortModel={sortModel}
					onSortModelChange={handleSortModelChange}
					onRowClick={(id) => router.push(`/speed/${id}`)}
				/>
			</Stack>
		</Container>
	);
}
