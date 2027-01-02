'use client';

import { Container, Stack } from '@mui/material';

import { type SpeedData } from '../types';
import SpeedDetailActions from './speedDetailActions';
import SpeedDetailInfo from './speedDetailInfo';
import SpeedDetailVideo from './speedDetailVideo';

export default function SpeedDetail({
	speedData,
	canManage,
	isAdmin,
}: {
	speedData: SpeedData;
	canManage: boolean;
	isAdmin: boolean;
}) {
	return (
		<Container sx={{ pb: 2 }}>
			<Stack spacing={1}>
				<SpeedDetailActions speedData={speedData} canManage={canManage} isAdmin={isAdmin} />
				<SpeedDetailInfo speedData={speedData} canManage={canManage} />
				<SpeedDetailVideo video={speedData.video} />
			</Stack>
		</Container>
	);
}
