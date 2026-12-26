import { fetchSpeedList } from './fetchSpeedData';
import SpeedList from './index';
import { type SpeedSortKey } from './types';

export const dynamic = 'force-dynamic';

const VALID_SORT_KEYS: SpeedSortKey[] = [
	'characters',
	'name',
	'owner',
	'distance',
	'velocity',
	'max_velocity',
	'notes',
];

export default async function SpeedListPage({
	searchParams,
}: {
	searchParams: Promise<{
		search?: string;
		single_character?: string;
		page?: string;
		page_size?: string;
		sort_by?: string;
		sort_dir?: string;
	}>;
}) {
	const params = await searchParams;
	const search = params.search ?? '';
	const singleCharacter = params.single_character === 'true';
	const page = Math.max(0, Number.parseInt(params.page ?? '0', 10) || 0);
	const pageSize = Math.min(Math.max(Number.parseInt(params.page_size ?? '25', 10) || 25, 1), 100);
	const sortBy = VALID_SORT_KEYS.includes(params.sort_by as SpeedSortKey)
		? (params.sort_by as SpeedSortKey)
		: 'velocity';
	const sortDir = params.sort_dir === 'asc' ? 'asc' : 'desc';

	const data = await fetchSpeedList({ search, singleCharacter, page, pageSize, sortBy, sortDir });
	return (
		<SpeedList
			data={data}
			search={search}
			singleCharacter={singleCharacter}
			sortBy={sortBy}
			sortDir={sortDir}
		/>
	);
}
