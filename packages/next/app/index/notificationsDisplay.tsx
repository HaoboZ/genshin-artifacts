'use client';

import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import { Box, Paper, Stack, Typography } from '@mui/material';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import RespawnNotification from '@/components/respawnNotification';
import type { ReminderSchedule } from '@/components/respawnNotification/notificationActions';

const timers = [
	{
		storageKey: 'artifact-respawn',
		item: 'Artifacts Farming',
		icon: '/icons/essence.png',
		minutes: 24 * 60 + 2,
	},
	{
		storageKey: 'specialties-respawn',
		item: 'Specialties Farming',
		icon: '/icons/materials.png',
		minutes: 48 * 60 + 2,
	},
	{
		storageKey: 'crystals-respawn',
		item: 'Crystals Farming',
		icon: '/icons/crystal.png',
		minutes: 72 * 60 + 2,
	},
	{
		storageKey: 'parametric-transformer',
		item: 'Parametric Transformer',
		icon: '/icons/materials.png',
		minutes: 166 * 60 + 2,
	},
];

export default function NotificationsDisplay({
	initialSchedules,
	authenticated,
}: {
	initialSchedules: Record<string, ReminderSchedule>;
	authenticated: boolean;
}) {
	const router = useRouter();

	const [schedules, setSchedules] = useState(initialSchedules);

	useEffect(() => {
		if (authenticated) setSchedules(initialSchedules);
	}, [authenticated, initialSchedules]);

	useEffect(() => {
		if (authenticated) return;
		const localSchedules: Record<string, ReminderSchedule> = {};
		for (const timer of timers) {
			try {
				const saved = JSON.parse(localStorage.getItem(timer.storageKey) ?? 'null');
				if (typeof saved?.id === 'string' && typeof saved?.time === 'number') {
					localSchedules[timer.storageKey] = {
						key: timer.storageKey,
						id: saved.id,
						time: saved.time,
					};
				}
			} catch (error) {
				console.warn('Could not read this device reminder', error);
			}
		}
		setSchedules(localSchedules);
	}, [authenticated]);

	return (
		<Paper variant='outlined' sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 3 }}>
			<Stack sx={{ gap: 2 }}>
				<Stack sx={{ flexDirection: 'row', gap: 1.5, alignItems: 'center' }}>
					<Box
						sx={{
							display: 'grid',
							placeItems: 'center',
							width: 42,
							height: 42,
							borderRadius: 2,
							bgcolor: 'primary.main',
							color: 'primary.contrastText',
						}}>
						<NotificationsActiveOutlinedIcon />
					</Box>
					<Typography variant='h6'>Respawn reminders</Typography>
				</Stack>
				<Box className='onesignal-customlink-container' sx={{ minHeight: '0 !important' }} />
				<Stack spacing={1}>
					{timers.map((timer) => (
						<RespawnNotification
							key={timer.storageKey}
							{...timer}
							reminder={schedules[timer.storageKey]}
							authenticated={authenticated}
							onReminderChange={(reminder) => {
								if (authenticated) {
									setSchedules((current) => ({ ...current, [reminder.key]: reminder }));
									router.refresh();
									return;
								}
								localStorage.setItem(
									reminder.key,
									JSON.stringify({ id: reminder.id, time: reminder.time }),
								);
								setSchedules((current) => ({ ...current, [reminder.key]: reminder }));
							}}
						/>
					))}
				</Stack>
			</Stack>
		</Paper>
	);
}
