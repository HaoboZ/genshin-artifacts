export type CompareRoute = {
	id: string;
	src?: string;
	offset: number;
	characters: string[];
	name?: string;
	distance?: number;
	velocity?: number;
	maxVelocity?: number;
};

export type PlayableRoute = CompareRoute & {
	src: string;
	routeIndex: number;
};

export type ElementRefs<T extends HTMLElement> = {
	current: Array<T | null>;
};
