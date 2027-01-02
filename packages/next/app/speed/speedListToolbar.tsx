'use client';

import { Add as AddIcon, HelpOutlined as HelpOutlineIcon } from '@mui/icons-material';
import { Button, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';

import FormattedTextField from '@/components/formattedTextField';

import { type CharacterCountFilter } from './types';

export default function SpeedListToolbar({
	searchInput,
	onSearchChange,
	characterCount,
	isAdmin,
	isSignedIn,
	selectedCount,
	onAdd,
	onHelp,
	onCharacterCountChange,
	onCompare,
}: {
	searchInput: string;
	onSearchChange: (value: string) => void;
	characterCount: CharacterCountFilter;
	isAdmin: boolean;
	isSignedIn: boolean;
	selectedCount: number;
	onAdd: () => void;
	onHelp: () => void;
	onCharacterCountChange: (value: CharacterCountFilter) => void;
	onCompare: () => void;
}) {
	return (
		<Stack
			direction='row'
			spacing={1}
			useFlexGap
			component={Paper}
			sx={{ p: 1, alignItems: 'center', flexWrap: 'wrap' }}>
			<Button variant='contained' startIcon={<AddIcon />} onClick={onAdd}>
				Add Speed
			</Button>
			<Button variant='outlined' startIcon={<HelpOutlineIcon />} onClick={onHelp}>
				Help
			</Button>
			<FormattedTextField
				fullWidth={false}
				size='small'
				label='Search'
				placeholder='Name, Characters, Notes'
				value={searchInput}
				onChange={(event) => onSearchChange(event.target.value)}
				sx={{ minWidth: 300, maxWidth: '100%' }}
			/>
			<Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
				<Typography>Characters:</Typography>
				<ToggleButtonGroup
					exclusive
					size='small'
					value={characterCount}
					onChange={(_, value: CharacterCountFilter | null) => {
						if (value) onCharacterCountChange(value);
					}}>
					<ToggleButton value='all'>All</ToggleButton>
					<ToggleButton value='single'>Single</ToggleButton>
					<ToggleButton value='multi'>Multi</ToggleButton>
					{isAdmin ? (
						<ToggleButton value='duplicates'>Duplicates</ToggleButton>
					) : (
						isSignedIn && <ToggleButton value='mine'>Mine</ToggleButton>
					)}
				</ToggleButtonGroup>
			</Stack>
			<Button variant='outlined' disabled={selectedCount < 2} onClick={onCompare}>
				Compare
			</Button>
		</Stack>
	);
}
