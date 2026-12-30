import axios from 'axios';

import type {
	CharacterCountFilter,
	PaginatedSpeedResponse,
	SpeedData,
	SpeedSortKey,
} from './types';

function endpoint(path: string) {
	const baseUrl = process.env.NEXT_PUBLIC_ROUTE_URL;
	if (!baseUrl) throw new Error('NEXT_PUBLIC_ROUTE_URL is not configured');
	return `${baseUrl.replace(/\/$/, '')}/${path}`;
}

export const speedUrl = (id?: string) =>
	id ? endpoint(`speed/${encodeURIComponent(id)}`) : endpoint('speed');

export async function fetchSpeedList({
	search = '',
	characterCount = 'all',
	page = 0,
	pageSize = 25,
	sortBy = 'velocity',
	sortDir = 'desc',
	authToken,
}: {
	search?: string;
	characterCount?: CharacterCountFilter;
	page?: number;
	pageSize?: number;
	sortBy?: SpeedSortKey;
	sortDir?: 'asc' | 'desc';
	authToken?: string;
} = {}) {
	const { data } = await axios.get<PaginatedSpeedResponse>(speedUrl(), {
		params: {
			search,
			...(characterCount !== 'all' ? { character_count: characterCount } : {}),
			page,
			page_size: pageSize,
			sort_by: sortBy,
			sort_dir: sortDir,
		},
		...(authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : {}),
	});
	return data;
}

export async function fetchSpeed(id: string) {
	const { data } = await axios.get<SpeedData>(speedUrl(id));
	return data;
}

export function resolveSpeedVideoUrl(value?: string) {
	return value
		? `${process.env.NEXT_PUBLIC_ROUTE_URL?.replace(/\/$/, '')}/assets/${value}`
		: undefined;
}
