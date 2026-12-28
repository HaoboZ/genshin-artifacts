import axios from 'axios';

import type { MapData, MapSortKey, PaginatedMapsResponse, RouteData } from './types';

function endpoint(path: string) {
	const baseUrl = process.env.NEXT_PUBLIC_ROUTE_URL;
	if (!baseUrl) throw new Error('NEXT_PUBLIC_ROUTE_URL is not configured');
	return `${baseUrl.replace(/\/$/, '')}/${path}`;
}

export const routesUrl = () => endpoint('routes');
export const routeUrl = (id: string) => endpoint(`routes/${encodeURIComponent(id)}`);
export const mapsUrl = () => endpoint('maps');
export const mapUrl = (id: string) => endpoint(`maps/${encodeURIComponent(id)}`);

export async function fetchRoutes() {
	const { data } = await axios.get<RouteData[]>(routesUrl());
	return data;
}

export async function fetchRoute(id: string) {
	const { data } = await axios.get<RouteData>(routeUrl(id));
	return data;
}

type MapListOptions = {
	search?: string;
	moraOnly?: boolean;
	page?: number;
	pageSize?: number;
	sortBy?: MapSortKey;
	sortDir?: 'asc' | 'desc';
};

export async function fetchMapList({
	search = '',
	moraOnly = false,
	page = 0,
	pageSize = 25,
	sortBy = 'name',
	sortDir = 'asc',
}: MapListOptions = {}) {
	const { data } = await axios.get<PaginatedMapsResponse>(mapsUrl(), {
		params: {
			search,
			...(moraOnly ? { mora_only: 'true' } : {}),
			page,
			page_size: pageSize,
			sort_by: sortBy,
			sort_dir: sortDir,
		},
	});
	return data;
}

export async function fetchMaps() {
	const pageSize = 100;
	const items: MapData[] = [];
	for (let page = 0; ; page += 1) {
		const { items: pageItems, total } = await fetchMapList({ page, pageSize });
		items.push(...pageItems);
		if (items.length >= total || pageItems.length === 0) break;
	}
	return items;
}

export async function fetchMap(id: string) {
	const { data } = await axios.get<MapData>(mapUrl(id));
	return data;
}
