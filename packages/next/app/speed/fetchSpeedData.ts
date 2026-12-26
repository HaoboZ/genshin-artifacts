import axios from 'axios';

import type { PaginatedSpeedResponse, SpeedData, SpeedSortKey } from './types';

function endpoint(path: string) {
	const baseUrl = process.env.NEXT_PUBLIC_ROUTE_URL;
	if (!baseUrl) throw new Error('NEXT_PUBLIC_ROUTE_URL is not configured');
	return `${baseUrl.replace(/\/$/, '')}/${path}`;
}

export const speedUrl = (id?: string) =>
	id ? endpoint(`speed/${encodeURIComponent(id)}`) : endpoint('speed');

export async function fetchSpeedList({
	search = '',
	singleCharacter = false,
	page = 0,
	pageSize = 25,
	sortBy = 'velocity',
	sortDir = 'desc',
}: {
	search?: string;
	singleCharacter?: boolean;
	page?: number;
	pageSize?: number;
	sortBy?: SpeedSortKey;
	sortDir?: 'asc' | 'desc';
} = {}) {
	const { data } = await axios.get<PaginatedSpeedResponse>(speedUrl(), {
		params: {
			search,
			...(singleCharacter ? { single_character: 'true' } : {}),
			page,
			page_size: pageSize,
			sort_by: sortBy,
			sort_dir: sortDir,
		},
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
