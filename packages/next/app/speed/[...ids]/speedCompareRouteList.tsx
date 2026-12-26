import { DeleteOutlined as DeleteIcon } from '@mui/icons-material';
import { IconButton, List, ListItem, ListItemText, Stack } from '@mui/material';

import { charactersInfo } from '@/app/api/characters';
import CharacterImage from '@/app/characters/characterImage';

import { type CompareRoute, type ElementRefs } from './speedCompareTypes';

export default function SpeedCompareRouteList({
	routes,
	progressCanvasRefs,
	onRemove,
}: {
	routes: CompareRoute[];
	progressCanvasRefs: ElementRefs<HTMLCanvasElement>;
	onRemove: (id: string) => void;
}) {
	return (
		<List dense>
			{routes.map((route, index) => {
				const characterNames = route.characters.map(
					(key) => charactersInfo[key as keyof typeof charactersInfo]?.name ?? key,
				);

				return (
					<ListItem key={route.id} divider>
						<Stack direction='row' spacing={1.5} sx={{ alignItems: 'center', width: '100%' }}>
							<IconButton
								size='small'
								color='error'
								title='Remove from comparison'
								onClick={() => onRemove(route.id)}>
								<DeleteIcon />
							</IconButton>
							<Stack direction='row' spacing={0.5}>
								{route.characters.map((key) => {
									const character = charactersInfo[key as keyof typeof charactersInfo];
									return character ? (
										<CharacterImage key={key} character={character} size={36} />
									) : null;
								})}
							</Stack>
							<ListItemText
								primary={characterNames.join(', ') || route.name || 'Speed Route'}
								secondary={`${route.distance ?? '-'} m, ${route.velocity ?? '-'} m/s - ${route.maxVelocity ?? '-'} m/s`}
								sx={{ minWidth: 0 }}
							/>
							{route.src && (
								<canvas
									ref={(element) => {
										progressCanvasRefs.current[index] = element;
									}}
									style={{
										display: 'block',
										flex: '0 0 min(30vw, 240px)',
										width: 'min(30vw, 240px)',
										height: 14,
										backgroundColor: '#000',
									}}
								/>
							)}
						</Stack>
					</ListItem>
				);
			})}
		</List>
	);
}
