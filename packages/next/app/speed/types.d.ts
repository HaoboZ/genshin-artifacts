export type SpeedData = {
	id: string;
	characters: string[];
	name?: string;
	owner?: string;
	distance?: number;
	velocity?: number;
	maxVelocity?: number;
	offset: number;
	notes?: string;
	video?: string;
};

export type PaginatedSpeedResponse = {
	items: SpeedData[];
	total: number;
	page: number;
	pageSize: number;
};

export type CharacterCountFilter = 'all' | 'single' | 'multi' | 'duplicates' | 'mine';

export type SpeedSortKey =
	'characters' | 'name' | 'owner' | 'distance' | 'velocity' | 'max_velocity' | 'notes';
