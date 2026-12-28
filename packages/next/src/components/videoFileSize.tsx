'use client';

import { Typography, type TypographyProps } from '@mui/material';
import useSWR from 'swr';

import { fetchAssetFileSize } from '@/helpers/fetchAssetFileSize';
import { formatFileSize } from '@/helpers/formatFileSize';

type Props = TypographyProps & {
	url?: string;
	placeholder?: string;
};

export default function VideoFileSize({ url, placeholder = '-', ...typographyProps }: Props) {
	const { data, error } = useSWR(url, fetchAssetFileSize, {
		revalidateIfStale: false,
		revalidateOnFocus: false,
		revalidateOnReconnect: false,
		shouldRetryOnError: false,
	});

	const text =
		data !== undefined ? formatFileSize(data) : !url || error ? placeholder : '\u2026';

	return (
		<Typography component='span' variant='inherit' {...typographyProps}>
			{text}
		</Typography>
	);
}
