'use client';

import { Fragment } from 'react';
import useSWR from 'swr';

import { fetchAssetFileSize } from '@/helpers/fetchAssetFileSize';
import { formatFileSize } from '@/helpers/formatFileSize';

type Props = {
	url?: string;
	placeholder?: string;
};

export default function VideoFileSize({ url, placeholder = '-' }: Props) {
	const { data, error } = useSWR(url, fetchAssetFileSize, {
		revalidateIfStale: false,
		revalidateOnFocus: false,
		revalidateOnReconnect: false,
		shouldRetryOnError: false,
	});

	const text = data !== undefined ? formatFileSize(data) : !url || error ? placeholder : '';

	return <Fragment>{text}</Fragment>;
}
