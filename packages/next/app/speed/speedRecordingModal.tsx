'use client';

import { DialogContent, DialogTitle, Stack, Typography } from '@mui/material';

import DialogWrapper from '@/providers/modal/dialogWrapper';

const stages = [
	{ server: 'NA', id: '24698908261' },
	{ server: 'EU', id: '24867855379' },
	{ server: 'ASIA', id: '21621545913' },
];

export default function SpeedRecordingModal() {
	return (
		<DialogWrapper maxWidth='sm'>
			<DialogTitle>How to Record and Upload</DialogTitle>
			<DialogContent>
				<Stack spacing={1}>
					<Typography>
						Requires login in Settings page with Google to prevent spamming.
					</Typography>
					<Typography>
						Record a speed run on the Miliastra stage for your server, then upload the video
						in the form.
					</Typography>
					<Stack spacing={0.5}>
						<Typography variant='h6'>Miliastra stages</Typography>
						{stages.map((stage) => (
							<Typography key={stage.server}>
								{stage.server}: {stage.id}
							</Typography>
						))}
					</Stack>
					<Typography>
						Keep the timer and on-screen measurements visible for the whole clip. Timing
						starts when you switch characters and stops when you switch off. This can be
						toggled in the gadget menu.
					</Typography>
					<Typography>
						Edit the video so that 0.5 secs before starting and 0.5 secs after stopping for a
						clean recording.
					</Typography>
					<Typography>
						Set the timer start offset to the moment the timer begins (character switching).
					</Typography>
					<Typography>
						After you choose a file, distance and velocity are filled in from the video when
						they can be read.
					</Typography>
				</Stack>
			</DialogContent>
		</DialogWrapper>
	);
}
