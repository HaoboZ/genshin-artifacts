'use server';

import axios from 'axios';
import { cookies } from 'next/headers';

import { type SpeedData } from './types';

async function authHeaders() {
	const token = (await cookies()).get('AUTH_TOKEN')?.value;
	if (!token) throw new Error('Sign in with Google to manage speed entries.');
	return { Authorization: `Bearer ${token}` };
}

export async function updateSpeed(speedData: Omit<SpeedData, 'video'>) {
	const headers = await authHeaders();
	const payload = {
		name: speedData.name ?? null,
		characters: speedData.characters,
		distance: speedData.distance,
		velocity: speedData.velocity,
		maxVelocity: speedData.maxVelocity,
		offset: speedData.offset,
		notes: speedData.notes,
	};

	await axios.post(`${process.env.NEXT_PUBLIC_ROUTE_URL}/speed/${speedData.id}`, payload, {
		headers,
	});
	return speedData.id;
}

export async function createSpeed(speedData: Omit<SpeedData, 'id' | 'video'>) {
	const { data } = await axios.post<SpeedData>(
		`${process.env.NEXT_PUBLIC_ROUTE_URL}/speed`,
		speedData,
		{ headers: await authHeaders() },
	);
	return data;
}

export async function deleteSpeed(id: string) {
	await axios.delete(`${process.env.NEXT_PUBLIC_ROUTE_URL}/speed/${id}`, {
		headers: await authHeaders(),
	});
}

export async function changeSpeedId(id: string, newId: string) {
	const { data } = await axios.patch<{ id: string }>(
		`${process.env.NEXT_PUBLIC_ROUTE_URL}/speed/${id}`,
		{ newId },
		{ headers: await authHeaders() },
	);
	return data.id;
}
