'use client';

import { DialogContent, DialogTitle, Stack, Typography } from '@mui/material';

import DialogWrapper from '@/providers/modal/dialogWrapper';

const stages = [
	{ server: 'NA', id: '24698908261' },
	{ server: 'EU', id: '24867855379' },
	{ server: 'ASIA', id: '21621545913' },
];

export default function RecordingHelpModal() {
	return (
		<DialogWrapper maxWidth='sm'>
			<DialogTitle>How to Record and Upload</DialogTitle>
			<DialogContent>
				<Stack spacing={1}>
					<Typography>
						Record a speed run on the Miliastra stage for your server, then upload the video
						in the form. Record full screen with any recording software.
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
						Press the Gadget button to reset the run. Keep the timer and on-screen
						measurements visible for the whole clip. Start with Traveler and switch to the
						character to start the timer, switching off stops the timer.
					</Typography>
					<Typography>
						Edit the video so that 0.5 secs before starting and 0.5 secs after stopping for a
						clean recording.
					</Typography>
					<Typography>
						Requires login in Settings page with Google in order to upload to prevent
						spamming.
					</Typography>
					<Typography>
						Set the timer start offset to the moment the timer begins (character switching).
					</Typography>
					<Typography>
						Distance and velocity are filled in from the video when they can be read.
					</Typography>
				</Stack>
			</DialogContent>
		</DialogWrapper>
	);
}
