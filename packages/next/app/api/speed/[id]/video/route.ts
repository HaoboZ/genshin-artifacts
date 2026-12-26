import { cookies } from 'next/headers';

export const runtime = 'nodejs';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
	const token = (await cookies()).get('AUTH_TOKEN')?.value;
	if (!token) {
		return Response.json(
			{ error: 'Sign in with Google to manage speed entries.' },
			{ status: 401 },
		);
	}

	const routeUrl = process.env.NEXT_PUBLIC_ROUTE_URL;
	if (!routeUrl) {
		return Response.json({ error: 'NEXT_PUBLIC_ROUTE_URL is not configured.' }, { status: 500 });
	}

	const contentType = request.headers.get('Content-Type');
	if (!contentType?.startsWith('multipart/form-data')) {
		return Response.json({ error: 'Expected multipart/form-data.' }, { status: 400 });
	}
	if (!request.body) {
		return Response.json({ error: 'No video file uploaded.' }, { status: 400 });
	}

	const { id } = await params;
	const init: RequestInit & { duplex: 'half' } = {
		method: 'PUT',
		headers: {
			'Authorization': `Bearer ${token}`,
			'Content-Type': contentType,
		},
		body: request.body,
		duplex: 'half',
		cache: 'no-store',
	};

	return fetch(`${routeUrl.replace(/\/$/, '')}/speed/${encodeURIComponent(id)}`, init);
}
