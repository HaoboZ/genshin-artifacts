import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { type BuildOverride, type BuildsState } from '@/types/data';
import { type CharacterKey } from '@/types/good';

const initialState: BuildsState = {};

const buildsSlice = createSlice({
	name: 'builds',
	initialState,
	reducers: {
		import(_state, { payload }: PayloadAction<BuildsState>) {
			return payload;
		},
		reset() {
			return initialState;
		},
		resetCharacter(state, { payload }: PayloadAction<CharacterKey>) {
			delete state[payload];
		},
		editBuild(
			state,
			{
				payload,
			}: PayloadAction<{
				key: CharacterKey;
				buildIndex: number;
				override: BuildOverride;
			}>,
		) {
			const builds = (state[payload.key] ??= {});
			const previous = builds[payload.buildIndex] ?? {};
			builds[payload.buildIndex] = {
				...previous,
				...payload.override,
				...(payload.override.mainStat && {
					mainStat: { ...previous.mainStat, ...payload.override.mainStat },
				}),
			};
		},
		addBuild(
			state,
			{
				payload,
			}: PayloadAction<{
				key: CharacterKey;
				buildIndex: number;
				build: BuildOverride;
			}>,
		) {
			const builds = (state[payload.key] ??= {});
			builds[payload.buildIndex] = payload.build;
		},
		deleteBuild(state, { payload }: PayloadAction<{ key: CharacterKey; buildIndex: number }>) {
			const builds = (state[payload.key] ??= {});
			builds[payload.buildIndex] = { omit: true };
		},
	},
});

export default buildsSlice.reducer;
export const { actions: buildsActions } = buildsSlice;
