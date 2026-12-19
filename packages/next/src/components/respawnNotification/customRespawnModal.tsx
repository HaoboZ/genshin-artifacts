import {
	Button,
	DialogActions,
	DialogContent,
	DialogTitle,
	TextField,
	Typography,
} from '@mui/material';
import dayjs from 'dayjs';
import { useState } from 'react';

import AsyncButton from '@/components/loaders/asyncButton';
import DialogWrapper from '@/providers/modal/dialogWrapper';
import useModalControls from '@/providers/modal/useModalControls';

function toLocalInput(date: Date) {
	const pad = (value: number) => `${value}`.padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function CustomRespawnModal({
	item,
	minutes,
	onSetReminder,
}: {
	item: string;
	minutes: number;
	onSetReminder: (time: number) => Promise<void>;
}) {
	const { closeModal } = useModalControls();

	const [now] = useState(() => new Date());
	const [customTime, setCustomTime] = useState(() => {
		const date = dayjs().add(minutes, 'minute').toDate();
		return toLocalInput(date);
	});

	return (
		<DialogWrapper maxWidth='xs'>
			<DialogTitle>Choose respawn time</DialogTitle>
			<DialogContent>
				<Typography variant='body2' sx={{ pb: 2 }}>
					{item}
				</Typography>
				<TextField
					label='Date and time'
					type='datetime-local'
					value={customTime}
					onChange={(event) => setCustomTime(event.target.value)}
					slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: toLocalInput(now) } }}
				/>
			</DialogContent>
			<DialogActions>
				<Button onClick={closeModal}>Back</Button>
				<AsyncButton
					variant='contained'
					disabled={!customTime || new Date(customTime).getTime() <= Date.now()}
					onClick={async () => {
						await onSetReminder(dayjs(customTime).valueOf());
						closeModal();
					}}>
					Set reminder
				</AsyncButton>
			</DialogActions>
		</DialogWrapper>
	);
}
