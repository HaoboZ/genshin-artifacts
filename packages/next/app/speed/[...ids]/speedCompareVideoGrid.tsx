import { Grid } from '@mui/material';

import { type ElementRefs, type PlayableRoute } from './speedCompareTypes';

export default function SpeedCompareVideoGrid({
	routes,
	aspectRatio,
	muted,
	videoRefs,
	canvasRefs,
	drawFrames,
	onLoadedMetadata,
}: {
	routes: PlayableRoute[];
	aspectRatio: number;
	muted: boolean;
	videoRefs: ElementRefs<HTMLVideoElement>;
	canvasRefs: ElementRefs<HTMLCanvasElement>;
	drawFrames: () => void;
	onLoadedMetadata: (index: number, video: HTMLVideoElement) => void;
}) {
	return (
		<Grid container spacing={1}>
			{routes.map((route, index) => (
				<Grid key={route.id} size={12 / routes.length}>
					<canvas
						ref={(element) => {
							canvasRefs.current[index] = element;
						}}
						style={{
							display: 'block',
							width: '100%',
							height: 'auto',
							maxHeight: 500,
							aspectRatio: String(aspectRatio),
							backgroundColor: '#000',
						}}
					/>
					<video
						ref={(element) => {
							videoRefs.current[index] = element;
						}}
						src={route.src}
						muted={muted}
						preload='metadata'
						playsInline
						onLoadedData={drawFrames}
						onSeeked={drawFrames}
						onLoadedMetadata={(event) => onLoadedMetadata(index, event.currentTarget)}
						style={{ display: 'none' }}
					/>
				</Grid>
			))}
		</Grid>
	);
}
