import { useMemo } from 'react';
import { omit, prop } from 'remeda';

import makeArray from '@/helpers/makeArray';
import data from '@/public/data/builds.json';
import { useAppSelector } from '@/store/hooks';
import { type Build, type BuildsState } from '@/types/data';
import { type CharacterKey } from '@/types/good';

export const baseBuilds: Record<CharacterKey, Build | Build[]> = omit(data, [
	'@lastUpdated',
]) as any;

export function mergeBuildOverrides(overrides: BuildsState): Record<CharacterKey, Build[]> {
	const merged = {} as Record<CharacterKey, Build[]>;

	for (const key of new Set([
		...(Object.keys(baseBuilds) as CharacterKey[]),
		...(Object.keys(overrides) as CharacterKey[]),
	])) {
		const characterBuilds = baseBuilds[key]
			? Array.isArray(baseBuilds[key])
				? baseBuilds[key]
				: [baseBuilds[key]]
			: [];
		const characterOverrides = overrides[key] ?? {};
		const usedIndexes = new Set<number>();
		const mergedBuilds = characterBuilds.flatMap((build, index) => {
			const buildIndex = build.buildIndex ?? index;
			usedIndexes.add(buildIndex);
			const override = characterOverrides[buildIndex];
			if (override?.omit) return [];
			return [
				override
					? {
							...build,
							...override,
							mainStat: { ...build.mainStat, ...override.mainStat },
						}
					: build,
			];
		});

		for (const [index, override] of Object.entries(characterOverrides)
			.map(([index, override]) => [Number(index), override] as const)
			.sort(([a], [b]) => a - b)) {
			if (usedIndexes.has(index) || override.omit) continue;
			mergedBuilds.push({ ...override, key, buildIndex: index } as Build);
		}

		merged[key] = mergedBuilds;
	}

	return merged;
}

export function getNextBuildIndex(key: CharacterKey, overrides: BuildsState): number {
	const overrideIndexes = Object.keys(overrides[key] ?? {}).map(Number);
	return Math.max(-1, ...getBaseBuildIndexes(key), ...overrideIndexes) + 1;
}

export function getCustomBuildCount(overrides: BuildsState): number {
	let count = 0;
	for (const key of Object.keys(overrides) as CharacterKey[]) {
		const baseIndexes = new Set(getBaseBuildIndexes(key));
		for (const [index, override] of Object.entries(overrides[key] ?? {})) {
			if (!baseIndexes.has(Number(index)) && !override.omit) count++;
		}
	}
	return count;
}

function getBaseBuildIndexes(key: CharacterKey): number[] {
	const characterBuilds = baseBuilds[key] ? makeArray(baseBuilds[key]) : [];
	return characterBuilds.map((build, index) => build.buildIndex ?? index);
}

export function useBuilds(): Record<CharacterKey, Build[]> {
	const overrides = useAppSelector(prop('builds'));
	return useMemo(() => mergeBuildOverrides(overrides), [overrides]);
}

export function useBuildsList(): Build[] {
	const characterBuilds = useBuilds();
	return useMemo(() => Object.values(characterBuilds).flat(), [characterBuilds]);
}
