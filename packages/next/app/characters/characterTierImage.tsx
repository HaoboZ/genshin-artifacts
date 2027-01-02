import { Fragment, useMemo } from 'react';

import { useBuilds } from '@/api/builds';
import { charactersInfo } from '@/api/characters';
import OverlayText from '@/components/overlayText';
import PercentBar, { combinePercents } from '@/components/stats/percentBar';
import arrDeepIndex from '@/helpers/arrDeepIndex';
import getFirst from '@/helpers/getFirst';
import { weightedPercent } from '@/helpers/stats';
import { type CharacterKey, type IGOOD } from '@/types/good';

import CharacterImage from './characterImage';

export default function CharacterTierImage({
	good,
	characterKey,
}: {
	good: IGOOD;
	characterKey: CharacterKey;
}) {
	const builds = useBuilds();
	const build = getFirst(builds[characterKey]);
	const character = good.characters.find(({ key }) => key === characterKey);

	const percent = useMemo(() => {
		const weapon = good.weapons.find(({ location }) => location === characterKey);
		const buildIndex = arrDeepIndex(build?.weapon, weapon?.key);
		const artifacts = good.artifacts.filter(
			({ location, buildIndex }) => location === characterKey && !buildIndex,
		);

		return combinePercents(
			{
				percent: weapon && buildIndex !== -1 ? 1 - buildIndex / build.weapon.length : 0,
				weight: 0.25,
			},
			...artifacts.map((artifact) => ({
				weight: 0.15,
				percent: weightedPercent(build, artifact),
			})),
		);
	}, [build, characterKey, good.artifacts, good.weapons]);

	return (
		<Fragment>
			<CharacterImage
				character={charactersInfo[characterKey]}
				size={65}
				sx={{ border: character ? 0 : 1, borderColor: 'red' }}>
				{character && (
					<Fragment>
						<OverlayText size={12}>C{character.constellation}</OverlayText>
						<OverlayText right size={12}>
							{character.level}
						</OverlayText>
					</Fragment>
				)}
			</CharacterImage>
			<PercentBar p={percent} />
		</Fragment>
	);
}
