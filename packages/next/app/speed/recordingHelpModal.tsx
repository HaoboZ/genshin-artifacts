'use client';

import { Box, DialogContent, DialogTitle, Divider, Stack, Typography } from '@mui/material';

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
				<Stack spacing={2}>
					<Stack spacing={0.5}>
						<Typography variant='subtitle1' sx={{ fontWeight: 'bold' }}>
							Before you start
						</Typography>
						<Typography variant='body2' color='text.secondary'>
							Sign in with Google on the Settings page to upload (required to prevent spam).
						</Typography>
					</Stack>
					<Divider />
					<Stack spacing={0.5}>
						<Typography variant='subtitle1' sx={{ fontWeight: 'bold' }}>
							1. Open the Miliastra stage
						</Typography>
						<Stack spacing={0.25} sx={{ pl: 1 }}>
							{stages.map((stage) => (
								<Typography key={stage.server} variant='body2'>
									<Box component='span' sx={{ fontWeight: 'bold', mr: 0.5 }}>
										{stage.server}:
									</Box>
									<Box component='span' sx={{ fontFamily: 'monospace' }}>
										{stage.id}
									</Box>
								</Typography>
							))}
						</Stack>
					</Stack>
					<Stack spacing={0.5}>
						<Typography variant='subtitle1' sx={{ fontWeight: 'bold' }}>
							2. Record your run
						</Typography>
						<Box component='ul' sx={{ pl: 2.5 }}>
							<Typography component='li' variant='body2'>
								Record in full screen using any recording software.
							</Typography>
							<Typography component='li' variant='body2'>
								Do not play background music while recording.
							</Typography>
							<Typography component='li' variant='body2'>
								Keep the timer and on-screen measurements visible for the entire clip.
							</Typography>
							<Typography component='li' variant='body2'>
								Press the Gadget button to reset the run.
							</Typography>
							<Typography component='li' variant='body2'>
								Start on Traveler, then switch to your character to start the timer.
								Switching off stops the timer.
							</Typography>
						</Box>
					</Stack>
					<Stack spacing={0.5}>
						<Typography variant='subtitle1' sx={{ fontWeight: 'bold' }}>
							3. Trim the video
						</Typography>
						<Typography variant='body2'>
							Keep about 0.5 seconds before the timer starts and 0.5 seconds after it stops
							for a clean clip.
						</Typography>
					</Stack>
					<Stack spacing={0.5}>
						<Typography variant='subtitle1' sx={{ fontWeight: 'bold' }}>
							4. Upload and submit
						</Typography>
						<Box component='ul' sx={{ pl: 2.5 }}>
							<Typography component='li' variant='body2'>
								Distance and velocity will auto-fill from the video when readable.
							</Typography>
							<Typography component='li' variant='body2'>
								Set the timer start offset to the moment you switch characters and the timer
								begins.
							</Typography>
						</Box>
					</Stack>
				</Stack>
			</DialogContent>
		</DialogWrapper>
	);
}
