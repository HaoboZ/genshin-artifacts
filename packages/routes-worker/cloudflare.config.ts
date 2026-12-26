import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'routes-worker',
		compatibilityDate: '2026-11-12',
		entrypoint: 'src/index.ts',
		cache: {
			enabled: true,
		},
		observability: {
			enabled: true,
		},
		env: {
			FIREBASE_PROJECT_ID: bindings.text('genshin-artifacts'),
			DB: bindings.d1({
				name: 'artifact-routes',
				id: '933114a2-624d-43ff-88b9-20af728326b5',
			}),
			BUCKET: bindings.r2({
				name: 'artifact-routes',
			}),
		},
	},
});
