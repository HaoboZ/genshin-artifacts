import { fetchMapList } from '../routes/fetchRouteData';
import { type MapSortKey } from '../routes/types';
import MapList from './index';

export const dynamic = 'force-dynamic';

const VALID_SORT_KEYS: MapSortKey[] = [
	'name',
	'owner',
	'notes',
	'type',
	'background',
	'spots',
	'mora',
	'time',
	'efficiency',
];

export default async function MapListPage({
	searchParams,
}: {
	searchParams: Promise<{
		search?: string;
		mora_only?: string;
		page?: string;
		page_size?: string;
		sort_by?: string;
		sort_dir?: string;
	}>;
}) {
	const params = await searchParams;
	const search = params.search ?? '';
	const moraOnly = params.mora_only === 'true';
	const page = Math.max(0, Number.parseInt(params.page ?? '0', 10) || 0);
	const pageSize = Math.min(Math.max(Number.parseInt(params.page_size ?? '25', 10) || 25, 1), 100);
	const sortBy = VALID_SORT_KEYS.includes(params.sort_by as MapSortKey)
		? (params.sort_by as MapSortKey)
		: 'name';
	const sortDir = params.sort_dir === 'desc' ? 'desc' : 'asc';

	const data = await fetchMapList({ search, moraOnly, page, pageSize, sortBy, sortDir });
	return (
		<MapList data={data} search={search} moraOnly={moraOnly} sortBy={sortBy} sortDir={sortDir} />
	);
}
