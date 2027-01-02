import { DialogTitle } from '@mui/material';
import { useRouter } from 'next/navigation';

import DialogWrapper from '@/providers/modal/dialogWrapper';
import useModalControls from '@/providers/modal/useModalControls';

import SpeedDataForm from './speedDataForm';
import { type SpeedData } from './types';

export default function AddSpeedDataModal({
	initialValues,
}: {
	initialValues?: Partial<SpeedData>;
}) {
	const router = useRouter();
	const { closeModal } = useModalControls();

	return (
		<DialogWrapper>
			<DialogTitle>{initialValues ? 'Improve Speed Entry' : 'Add Speed Entry'}</DialogTitle>
			<SpeedDataForm
				initialValues={initialValues}
				onSubmit={async (speedData) => {
					router.refresh();
					router.push(`/speed/${speedData.id}`);
					closeModal();
				}}
			/>
		</DialogWrapper>
	);
}
