import type { Point } from 'image-map-route';

export type BackgroundType =
	| 'none'
	| 'mondstadt'
	| 'liyue'
	| 'inazuma'
	| 'sumeru'
	| 'fontaine'
	| 'natlan'
	| 'nod_krai'
	| 'snezhnaya';

export type MapType = 'none' | 'extend' | 'extra';

export type RouteData = {
	id: string;
	name: string;
	owner?: string;
	notes?: string;
	maps: string[];
	mapsData?: MapData[];
};

export type MapData = {
	id: string;
	name: string;
	owner?: string;
	notes?: string;
	type?: MapType;
	text?: Text[];
	background?: BackgroundType;
	spots?: number;
	time?: number;
	mora?: number;
	efficiency?: number;
	x?: number | null;
	y?: number | null;
	image?: string;
	video?: string;
	points?: Point[];
};

export type Text = {
	text: string;
	x: number;
	y: number;
	fontSize?: number;
};

export type MapSortKey =
	'name' | 'owner' | 'notes' | 'type' | 'background' | 'spots' | 'mora' | 'time' | 'efficiency';

export type PaginatedMapsResponse = {
	items: MapData[];
	total: number;
	page: number;
	pageSize: number;
};
