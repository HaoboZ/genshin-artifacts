import { nanoid } from 'nanoid';

import { authenticate, type AuthUser } from '../auth';
import { getSpeedListFromDb, saveSpeedToDb } from '../db';
import type { CharacterCountFilter } from '../types';
import { cacheableJson, error, invalidateResourceCache, json } from '../utils';
import { handleSpeedIdEndpoint, parseSpeedJson, parseSpeedMultipart } from './speedId';

export async function handleSpeedEndpoint(
	request: Request,
	env: Env,
	pathname: string,
	ctx: ExecutionContext,
	user: AuthUser | null,
) {
	const speedId = getSpeedId(pathname);

	if (speedId) return handleSpeedIdEndpoint(request, env, speedId, ctx, user!);

	switch (request.method) {
		case 'GET': {
			const url = new URL(request.url);
			const search = url.searchParams.get('search') ?? '';
			const rawCharacterCount = url.searchParams.get('character_count');
			const page = Number.parseInt(url.searchParams.get('page') ?? '0', 10);
			const pageSize = Number.parseInt(url.searchParams.get('page_size') ?? '25', 10);
			const sortBy = url.searchParams.get('sort_by') ?? 'velocity';
			const sortDir = url.searchParams.get('sort_dir') === 'asc' ? 'asc' : 'desc';
			const authUser = user ?? (await authenticate(request, env));
			const isAdmin = authUser?.admin ?? false;
			const ownerEmail = authUser?.email;
			const characterCount: CharacterCountFilter =
				rawCharacterCount === 'single' ||
				rawCharacterCount === 'multi' ||
				(isAdmin && rawCharacterCount === 'duplicates') ||
				(!isAdmin && ownerEmail && rawCharacterCount === 'mine')
					? rawCharacterCount
					: 'all';
			const load = () =>
				getSpeedListFromDb(env, {
					search,
					searchOwner: isAdmin,
					ownerEmail,
					characterCount,
					page: Number.isNaN(page) ? 0 : page,
					pageSize: Number.isNaN(pageSize) ? 25 : pageSize,
					sortBy,
					sortDir,
				});
			return isAdmin || characterCount === 'mine' ? json(await load()) : cacheableJson(load);
		}
		case 'POST': {
			const contentType = request.headers.get('Content-Type') || '';
			const speedData = contentType.startsWith('multipart/form-data')
				? await parseSpeedMultipart(request, env, nanoid())
				: await parseSpeedJson(request, nanoid());
			speedData.owner = user!.admin ? undefined : user!.email;
			await saveSpeedToDb(env, speedData);
			await invalidateResourceCache(ctx, 'speed');
			return json(speedData, 201);
		}
		default:
			return error('Method Not Allowed', 405);
	}
}

function getSpeedId(pathname: string) {
	const parts = pathname.split('/').filter(Boolean);
	if (parts[0] !== 'speed' || parts.length > 2) return null;
	return parts[1] ?? null;
}
