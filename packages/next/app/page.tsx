import { Container, Grid } from '@mui/material';
import { prop, sortBy } from 'remeda';

import { fetchRoutes } from '@/api/routes/fetchRouteData';
import PageTitle from '@/components/page/pageTitle';

import WorldMap from './farming/worldMap';
import Notifications from './index/notifications';

export default async function MainPage() {
	const routesData = await fetchRoutes();

	return (
		<Container sx={{ pb: 2 }}>
			<PageTitle>Genshin Artifacts</PageTitle>
			<Grid container spacing={1}>
				<Grid size={{ xs: 12, md: 4 }}>
					<Notifications />
				</Grid>
				<Grid
					size={{ xs: 12, md: 8 }}
					sx={{ aspectRatio: '16 / 9', height: { xs: 'auto', md: 'calc(100vh - 130px)' } }}>
					<WorldMap routesData={sortBy(routesData, prop('name'))} top />
				</Grid>
			</Grid>
		</Container>
	);
}
