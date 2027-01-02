import { type AvatarProps, Box } from '@mui/material';
import { useMemo } from 'react';

import { useBuilds } from '@/api/builds';
import { charactersInfo } from '@/api/characters';
import PercentBar from '@/components/stats/percentBar';
import arrDeepIndex from '@/helpers/arrDeepIndex';
import getFirst from '@/helpers/getFirst';
import { type IWeapon } from '@/types/good';

import CharacterImage from '../characters/characterImage';
import WeaponImage from './weaponImage';

export default function WeaponCharacterImage({
	weapon,
	size = 100,
	children,
	...props
}: { weapon: IWeapon; size?: number } & AvatarProps) {
	const builds = useBuilds();
	const character = charactersInfo[weapon.location];
	const build = getFirst(builds[weapon.location]);

	const percent = useMemo(() => {
		if (!build) return 0;
		const index = arrDeepIndex(build.weapon, weapon.key);
		return index === -1 ? 0 : 1 - arrDeepIndex(build.weapon, weapon.key) / build.weapon.length;
	}, [build, weapon.key]);

	return (
		<Box sx={{ width: size }}>
			<WeaponImage weapon={weapon} {...props}>
				{character && (
					<CharacterImage
						character={character}
						size={size / 2}
						sx={{ position: 'absolute', bottom: 0, right: 0, border: 1 }}
					/>
				)}
				{children}
			</WeaponImage>
			{character && <PercentBar p={percent} />}
		</Box>
	);
}
