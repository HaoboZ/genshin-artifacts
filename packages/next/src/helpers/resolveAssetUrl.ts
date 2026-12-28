export function resolveAssetUrl(value?: string) {
	if (!value) return undefined;
	if (/^(https?:|blob:|data:)/.test(value)) return value;
	const baseUrl = process.env.NEXT_PUBLIC_ROUTE_URL?.replace(/\/$/, '');
	return baseUrl ? `${baseUrl}/assets/${value}` : undefined;
}
