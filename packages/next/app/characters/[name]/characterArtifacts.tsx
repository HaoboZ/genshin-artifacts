import { Grid } from '@mui/material';
import { useMemo } from 'react';
import { indexBy, prop } from 'remeda';

import { artifactSlotOrder } from '@/api/artifacts';
import PageSection from '@/components/page/pageSection';
import { useModal } from '@/providers/modal';
import dynamicModal from '@/providers/modal/dynamicModal';
import { useAppSelector } from '@/store/hooks';
import { type CharacterKey } from '@/types/good';

import ArtifactStatCard from '../../artifacts/artifactStatCard';

const ArtifactModal = dynamicModal(() => import('../../artifacts/modals/artifactModal'));

export default function CharacterArtifacts({ characterKey }: { characterKey: CharacterKey }) {
	const { showModal } = useModal();
	const artifacts = useAppSelector(prop('good', 'artifacts'));

	const characterArtifacts = useMemo(
		() =>
			indexBy(
				artifacts.filter(({ location }) => location === characterKey),
				prop('slotKey'),
			),
		[artifacts, characterKey],
	);

	return (
		<PageSection title='Artifacts'>
			<Grid container spacing={1}>
				{artifactSlotOrder.map((slot) => {
					const artifact = characterArtifacts[slot];

					return (
						<Grid key={slot} size={{ xs: 6, sm: 4 }}>
							<ArtifactStatCard
								hideCharacter
								artifact={artifact}
								slot={slot}
								sx={{ ':hover': { cursor: 'pointer' } }}
								onClick={() => {
									if (artifact) showModal(ArtifactModal, { props: { artifact } });
								}}
							/>
						</Grid>
					);
				})}
			</Grid>
		</PageSection>
	);
}
