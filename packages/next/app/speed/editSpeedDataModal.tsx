import { DialogTitle } from '@mui/material';
import { useRouter } from 'next/navigation';

import DialogWrapper from '@/providers/modal/dialogWrapper';
import useModalControls from '@/providers/modal/useModalControls';

import SpeedDataForm from './speedDataForm';
import { type SpeedData } from './types';

export default function EditSpeedDataModal({ speedData }: { speedData: SpeedData }) {
	const router = useRouter();
	const { closeModal } = useModalControls();

	return (
		<DialogWrapper>
			<DialogTitle>Edit Speed Entry</DialogTitle>
			<SpeedDataForm
				initialValues={speedData}
				onSubmit={async () => {
					router.refresh();
					closeModal();
				}}
			/>
		</DialogWrapper>
	);
}
