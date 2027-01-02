import { nanoid } from 'nanoid';

import type { AuthUser } from '../auth';
import { changeSpeedIdInDb, deleteSpeedFromDb, getSpeedFromDb, saveSpeedToDb } from '../db';
import { type SpeedData } from '../types';
import { cacheableJson, error, invalidateResourceCache, json, toAssetKey } from '../utils';

const ALLOWED_VIDEO_EXTENSIONS: Record<string, string> = {
	mp4: 'video/mp4',
	webm: 'video/webm',
	mov: 'video/quicktime',
};

const CONTENT_TYPE_TO_EXT: Record<string, string> = {
	'video/mp4': 'mp4',
	'video/webm': 'webm',
	'video/quicktime': 'mov',
};

export async function handleSpeedIdEndpoint(
	request: Request,
	env: Env,
	speedId: string,
	ctx: ExecutionContext,
	user: AuthUser,
) {
	switch (request.method) {
		case 'GET': {
			return cacheableJson(() => getSpeedFromDb(env, speedId));
		}
		case 'PATCH': {
			if (!user.admin) return error('Forbidden', 403);
			await getSpeedFromDb(env, speedId);
			let body: unknown;
			try {
				body = await request.json<unknown>();
			} catch {
				return error('Invalid JSON body', 400);
			}
			if (!body || typeof body !== 'object' || !('newId' in body)) {
				return error('Invalid speed ID', 400);
			}
			const idValue = body.newId;
			if (typeof idValue !== 'string') return error('Invalid speed ID', 400);
			const newId = idValue.trim();
			if (!/^[A-Za-z0-9._~-]+$/.test(newId)) {
				return error('Invalid speed ID', 400);
			}
			if (newId === speedId) return json({ id: speedId });

			await changeSpeedIdInDb(env, speedId, newId);
			await invalidateResourceCache(ctx, 'speed');
			return json({ id: newId });
		}
		case 'POST': {
			const existing = await getSpeedFromDb(env, speedId);
			if (!user.admin && existing.owner !== user.email) return error('Forbidden', 403);
			const speedData = await parseSpeedUpdateBody(request, existing);
			speedData.owner = user.admin ? existing.owner : user.email;
			await saveSpeedToDb(env, speedData);
			await invalidateResourceCache(ctx, 'speed');
			return json(speedData);
		}
		case 'PUT': {
			const existingSpeed = await getSpeedFromDb(env, speedId);
			if (!user.admin && existingSpeed.owner !== user.email) return error('Forbidden', 403);
			const contentType = request.headers.get('Content-Type') || '';
			const response = contentType.startsWith('multipart/form-data')
				? await uploadMultipartVideo(request, env, existingSpeed)
				: await uploadVideo(request, env, existingSpeed, contentType);
			await invalidateResourceCache(ctx, 'speed');
			return response;
		}
		case 'DELETE': {
			const existingSpeed = await getSpeedFromDb(env, speedId);
			if (!user.admin && existingSpeed.owner !== user.email) return error('Forbidden', 403);
			const assetKey = toAssetKey(existingSpeed.video);
			if (assetKey) await env.BUCKET.delete(assetKey);
			await deleteSpeedFromDb(env, speedId);
			await invalidateResourceCache(ctx, 'speed');
			return json({
				success: true,
				deleted: [...(assetKey ? [assetKey] : []), `speed/${speedId}`],
			});
		}
		default:
			return error('Method Not Allowed', 405);
	}
}

async function parseSpeedUpdateBody(request: Request, existing: SpeedData): Promise<SpeedData> {
	try {
		const body = await request.json<Partial<SpeedData>>();
		if (body?.name !== undefined && body.name !== null && typeof body.name !== 'string') {
			throw error('Invalid speed data: name must be a string');
		}
		if (body.characters !== undefined && !Array.isArray(body.characters)) {
			throw error('Invalid speed data: characters must be an array');
		}

		return {
			id: existing.id,
			name:
				body.name === undefined
					? existing.name
					: typeof body.name === 'string' && body.name.trim()
						? body.name.trim()
						: undefined,
			characters: (body.characters ?? []).map(String).sort((a, b) => a.localeCompare(b)),
			distance: parseOptionalNumber(body.distance),
			velocity: parseOptionalNumber(body.velocity),
			maxVelocity: parseOptionalNumber(body.maxVelocity),
			offset: parseOptionalNumber(body.offset) ?? 0,
			notes: typeof body.notes === 'string' && body.notes.length > 0 ? body.notes : undefined,
			video: existing.video,
		};
	} catch (cause) {
		if (cause instanceof Response) throw cause;
		throw error('Invalid JSON body');
	}
}

export async function parseSpeedJson(request: Request, id: string): Promise<SpeedData> {
	try {
		const body = await request.json<Partial<SpeedData>>();
		if (body?.name !== undefined && body.name !== null && typeof body.name !== 'string') {
			throw error('Invalid speed data: name must be a string');
		}
		if (body?.characters !== undefined && !Array.isArray(body.characters)) {
			throw error('Invalid speed data: characters must be an array');
		}

		return {
			id,
			name: typeof body.name === 'string' ? body.name.trim() || undefined : undefined,
			characters: (body.characters ?? []).map(String).sort((a, b) => a.localeCompare(b)),
			distance: parseOptionalNumber(body.distance),
			velocity: parseOptionalNumber(body.velocity),
			maxVelocity: parseOptionalNumber(body.maxVelocity),
			offset: parseOptionalNumber(body.offset) ?? 0,
			notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim() : undefined,
		};
	} catch (cause) {
		if (cause instanceof Response) throw cause;
		throw error('Invalid JSON body');
	}
}

export async function parseSpeedMultipart(
	request: Request,
	env: Env,
	id: string,
): Promise<SpeedData> {
	const formData = await request.formData();
	const name = String(formData.get('name') ?? '').trim();

	const charactersRaw = formData.get('characters');
	let characters: string[] = [];
	if (typeof charactersRaw === 'string' && charactersRaw.trim()) {
		try {
			const parsed = JSON.parse(charactersRaw);
			if (!Array.isArray(parsed)) throw error('Invalid speed data: characters must be an array');
			characters = parsed.map(String).sort((a, b) => a.localeCompare(b));
		} catch (cause) {
			if (cause instanceof Response) throw cause;
			throw error('Invalid speed data: characters must be a JSON array');
		}
	}

	const notesRaw = formData.get('notes');
	const notes = typeof notesRaw === 'string' && notesRaw.trim() ? notesRaw.trim() : undefined;

	const fileEntry = formData.get('file');
	let video: string | undefined;
	if (fileEntry instanceof File && fileEntry.size > 0) {
		const ext = getExtension(fileEntry.name, fileEntry.type);
		if (!ext) throw error(`Unsupported file type (${fileEntry.type || 'unknown'})`);
		const contentType = ALLOWED_VIDEO_EXTENSIONS[ext];
		video = `${nanoid()}.${ext}`;
		const buffer = await fileEntry.arrayBuffer();
		await env.BUCKET.put(`assets/${video}`, buffer, { httpMetadata: { contentType } });
	}

	return {
		id,
		name: name || undefined,
		characters,
		distance: parseOptionalNumber(formData.get('distance')),
		velocity: parseOptionalNumber(formData.get('velocity')),
		maxVelocity: parseOptionalNumber(formData.get('maxVelocity')),
		offset: parseOptionalNumber(formData.get('offset')) ?? 0,
		notes,
		video,
	};
}

function parseOptionalNumber(value: unknown): number | undefined {
	if (value === undefined || value === null || value === '') return undefined;
	const num = Number(value);
	return Number.isFinite(num) ? num : undefined;
}

async function uploadVideo(request: Request, env: Env, speedData: SpeedData, contentType: string) {
	const ext = CONTENT_TYPE_TO_EXT[contentType];
	if (!ext) {
		return error(`Invalid content type. Allowed: ${Object.keys(CONTENT_TYPE_TO_EXT).join(', ')}`);
	}

	const key = `${nanoid()}.${ext}`;
	const oldAssetKey = toAssetKey(speedData.video);
	if (!request.body) return error('No video uploaded', 400);
	const body = request.body;
	await env.BUCKET.put(`assets/${key}`, body, { httpMetadata: { contentType } });
	if (oldAssetKey) await env.BUCKET.delete(oldAssetKey);
	speedData.video = key;
	await saveSpeedToDb(env, speedData);

	return json({ success: true, key, url: `/assets/${key}` });
}

async function uploadMultipartVideo(request: Request, env: Env, speedData: SpeedData) {
	const formData = await request.formData();
	let file: File | undefined;
	for (const [, value] of formData.entries()) {
		if (value instanceof File) {
			file = value;
			break;
		}
	}
	if (!file) return error('No video file uploaded');

	const ext = getExtension(file.name, file.type);
	if (!ext) {
		return error(`Unsupported file type (${file.type || 'unknown'})`);
	}

	const contentType = ALLOWED_VIDEO_EXTENSIONS[ext];
	const key = `${nanoid()}.${ext}`;
	const oldAssetKey = toAssetKey(speedData.video);
	const buffer = await file.arrayBuffer();
	await env.BUCKET.put(`assets/${key}`, buffer, { httpMetadata: { contentType } });
	if (oldAssetKey) await env.BUCKET.delete(oldAssetKey);
	speedData.video = key;
	await saveSpeedToDb(env, speedData);

	return json({ success: true, key, url: `/assets/${key}` });
}

function getExtension(filename: string, mimeType: string) {
	const extMatch = filename.match(/\.([a-z0-9]+)$/i);
	if (extMatch) {
		const ext = extMatch[1].toLowerCase();
		if (ALLOWED_VIDEO_EXTENSIONS[ext]) return ext;
	}

	return CONTENT_TYPE_TO_EXT[mimeType];
}
