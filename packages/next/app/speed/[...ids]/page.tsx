import { Container } from '@mui/material';
import { notFound } from 'next/navigation';

import PageBack from '@/components/page/pageBack';

import { fetchSpeed, resolveSpeedVideoUrl } from '../fetchSpeedData';
import SpeedCompare from './index';

export const dynamic = 'force-dynamic';

export default async function SpeedComparePage({ params }: { params: Promise<{ ids: string[] }> }) {
	const { ids } = await params;
	if (ids.length < 2 || ids.length > 4) notFound();

	const speeds = await Promise.all(ids.map(fetchSpeed));

	return (
		<Container sx={{ pb: 2 }}>
			<PageBack backButton />
			<SpeedCompare
				routes={speeds.map((speed) => ({
					id: speed.id,
					src: resolveSpeedVideoUrl(speed.video),
					offset: speed.offset,
					characters: speed.characters,
					name: speed.name,
					distance: speed.distance,
					velocity: speed.velocity,
					maxVelocity: speed.maxVelocity,
				}))}
			/>
		</Container>
	);
}
