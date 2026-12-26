import { Container } from '@mui/material';

import PageTitle from '@/components/page/pageTitle';

import TalentBooks from './talentBooks';
import TalentsWeekly from './talentsWeekly';

export default function Talents() {
	return (
		<Container sx={{ pb: 2 }}>
			<PageTitle>Talents</PageTitle>
			<TalentBooks />
			<TalentsWeekly />
		</Container>
	);
}
