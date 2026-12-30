import { cookies } from 'next/headers';

import { getInitialAccount } from '@/app/settings/getInitialAccount';

import { fetchSpeedList } from './fetchSpeedData';
import SpeedList from './index';
import { type CharacterCountFilter, type SpeedSortKey } from './types';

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
		character_count?: string;
		page?: string;
		page_size?: string;
		sort_by?: string;
		sort_dir?: string;
		help?: string;
	}>;
}) {
	const params = await searchParams;
	const search = params.search ?? '';
	const showHelp = params.help === 'true' || params.help === '1' || params.help === '';
	const account = await getInitialAccount();
	const isAdmin = !!account?.admin;
	const isSignedIn = !!account;
	const characterCount: CharacterCountFilter =
		params.character_count === 'single' ||
		params.character_count === 'multi' ||
		(isAdmin && params.character_count === 'duplicates') ||
		(!isAdmin && isSignedIn && params.character_count === 'mine')
			? params.character_count
			: 'all';
	const page = Math.max(0, Number.parseInt(params.page ?? '0', 10) || 0);
	const pageSize = Math.min(Math.max(Number.parseInt(params.page_size ?? '25', 10) || 25, 1), 100);
	const sortBy =
		VALID_SORT_KEYS.includes(params.sort_by as SpeedSortKey) &&
		(isAdmin || params.sort_by !== 'owner')
			? (params.sort_by as SpeedSortKey)
			: 'velocity';
	const sortDir = params.sort_dir === 'asc' ? 'asc' : 'desc';

	const authToken =
		isAdmin || characterCount === 'mine' ? (await cookies()).get('AUTH_TOKEN')?.value : undefined;
	const data = await fetchSpeedList({
		search,
		characterCount,
		page,
		pageSize,
		sortBy,
		sortDir,
		authToken,
	});
	return (
		<SpeedList
			data={data}
			search={search}
			characterCount={characterCount}
			sortBy={sortBy}
			sortDir={sortDir}
			isAdmin={isAdmin}
			isSignedIn={isSignedIn}
			showHelp={showHelp}
		/>
	);
}
