import { getInitialAccount } from '@/app/settings/getInitialAccount';

import { fetchSpeed } from '../fetchSpeedData';
import SpeedDetail from './index';

export const dynamic = 'force-dynamic';

export default async function SpeedDetailPage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const speedData = await fetchSpeed(id);
	const account = await getInitialAccount();
	const canManage =
		!!account &&
		(account.admin || account.email.toLowerCase() === speedData.owner?.toLowerCase());
	return <SpeedDetail speedData={speedData} canManage={canManage} />;
}
