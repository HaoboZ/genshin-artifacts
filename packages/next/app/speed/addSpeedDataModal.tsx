import { DialogTitle } from '@mui/material';
import { useRouter } from 'next/navigation';

import DialogWrapper from '@/providers/modal/dialogWrapper';
import useModalControls from '@/providers/modal/useModalControls';

import SpeedDataForm from './speedDataForm';

export default function AddSpeedDataModal() {
	const router = useRouter();
	const { closeModal } = useModalControls();

	return (
		<DialogWrapper>
			<DialogTitle>Add Speed Entry</DialogTitle>
			<SpeedDataForm
				onSubmit={async (speedData) => {
					router.refresh();
					router.push(`/speed/${speedData.id}`);
					closeModal();
				}}
			/>
		</DialogWrapper>
	);
}
