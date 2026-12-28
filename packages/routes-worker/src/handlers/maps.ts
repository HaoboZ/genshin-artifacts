import { nanoid } from 'nanoid';

import type { AuthUser } from '../auth';
import { getMapsListFromDb, saveMapToDb } from '../db';
import type { MapSortKey } from '../types';
import { cacheableJson, error, invalidateResourceCache, json } from '../utils';
import { handleMapIdEndpoint, parseMapBody } from './mapId';

const MAP_SORT_KEYS: MapSortKey[] = [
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

export async function handleMapsEndpoint(
	request: Request,
	env: Env,
	pathname: string,
	ctx: ExecutionContext,
	user: AuthUser | null,
) {
	const mapId = getMapId(pathname);

	if (mapId) return handleMapIdEndpoint(request, env, mapId, ctx, user!);

	switch (request.method) {
		case 'GET': {
			const url = new URL(request.url);
			const search = url.searchParams.get('search') ?? '';
			const moraOnly = url.searchParams.get('mora_only') === 'true';
			const page = Number.parseInt(url.searchParams.get('page') ?? '0', 10);
			const pageSize = Number.parseInt(url.searchParams.get('page_size') ?? '25', 10);
			const sortByParam = url.searchParams.get('sort_by') as MapSortKey | null;
			const sortBy = sortByParam && MAP_SORT_KEYS.includes(sortByParam) ? sortByParam : 'name';
			const sortDir = url.searchParams.get('sort_dir') === 'desc' ? 'desc' : 'asc';
			return cacheableJson(() =>
				getMapsListFromDb(env, {
					search,
					moraOnly,
					page: Number.isNaN(page) ? 0 : page,
					pageSize: Number.isNaN(pageSize) ? 25 : pageSize,
					sortBy,
					sortDir,
				}),
			);
		}
		case 'POST': {
			const mapData = await parseMapBody(request, nanoid());
			mapData.owner = user!.admin ? undefined : user!.email;
			await saveMapToDb(env, mapData);
			await invalidateResourceCache(ctx, 'maps');
			return json(mapData, 201);
		}
		default:
			return error('Method Not Allowed', 405);
	}
}

function getMapId(pathname: string) {
	const parts = pathname.split('/').filter(Boolean);
	if (parts[0] !== 'maps' || parts.length > 2) return null;
	return parts[1] ?? null;
}
