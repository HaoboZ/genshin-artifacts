import { Container } from '@mui/material';
import Script from 'next/script';
import { type ReactNode } from 'react';

import PageTitle from '@/components/page/pageTitle';

import ArtifactSetFilter from './artifactSetFilter';

export default function ArtifactLayout({ children }: { children: ReactNode }) {
	return (
		<Container sx={{ pb: 2 }}>
			<PageTitle>Artifacts</PageTitle>
			<Script src='https://docs.opencv.org/4.x/opencv.js' />
			<ArtifactSetFilter />
			{children}
		</Container>
	);
}
