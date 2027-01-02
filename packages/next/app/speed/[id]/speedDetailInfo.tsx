import { Grid, Paper, Stack, Typography } from '@mui/material';

import { charactersInfo } from '@/app/api/characters';
import CharacterImage from '@/app/characters/characterImage';
import { obscureEmail } from '@/helpers/obscureEmail';

import { type SpeedData } from '../types';

export default function SpeedDetailInfo({
	speedData,
	canManage,
}: {
	speedData: SpeedData;
	canManage: boolean;
}) {
	return (
		<Paper sx={{ p: 2 }}>
			<Grid container spacing={1}>
				<Grid size={12}>
					<Stack direction='row' spacing={0.5}>
						{speedData.characters.map((key) => {
							const character = charactersInfo[key as keyof typeof charactersInfo];
							return character ? (
								<CharacterImage key={key} character={character} size={50} />
							) : null;
						})}
					</Stack>
				</Grid>
				{speedData.name && (
					<Grid size={12}>
						<Typography variant='h6'>{speedData.name}</Typography>
					</Grid>
				)}
				<Grid size={4}>
					<Typography variant='caption'>Distance</Typography>
					<Typography>{speedData.distance ?? '-'} m</Typography>
				</Grid>
				<Grid size={4}>
					<Typography variant='caption'>Velocity</Typography>
					<Typography>{speedData.velocity ?? '-'} m/s</Typography>
				</Grid>
				<Grid size={4}>
					<Typography variant='caption'>Max Velocity</Typography>
					<Typography>
						{speedData.maxVelocity ? `${speedData.maxVelocity} m/s` : '-'}
					</Typography>
				</Grid>
				{speedData.owner && (
					<Grid size={12}>
						<Typography variant='caption'>Owner</Typography>
						<Typography>
							{canManage ? speedData.owner : obscureEmail(speedData.owner)}
						</Typography>
					</Grid>
				)}
				{speedData.notes && (
					<Stack spacing={0.5}>
						<Typography variant='caption'>Notes</Typography>
						<Typography sx={{ whiteSpace: 'pre-wrap' }}>{speedData.notes}</Typography>
					</Stack>
				)}
			</Grid>
		</Paper>
	);
}
