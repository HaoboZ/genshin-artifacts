import { describe, expect, it } from 'bun:test';

import { EtaEstimator } from './etaEstimator';

// Progress crossings recorded from a 3.9s 1080p60 clip in the browser
// encoder: the opening is cheap, the middle is a flat plateau and the last
// bucket carries the encoder flush.
const MEASURED_TRACE: [number, number][] = [
	[0.57, 0.05],
	[0.99, 0.1],
	[1.4, 0.15],
	[2.43, 0.2],
	[4.17, 0.25],
	[5.71, 0.3],
	[7.92, 0.35],
	[10.53, 0.4],
	[13.56, 0.45],
	[16.19, 0.5],
	[18.98, 0.55],
	[21.77, 0.6],
	[24.75, 0.65],
	[27.35, 0.7],
	[30.34, 0.75],
	[33.39, 0.8],
	[36.55, 0.85],
	[39.23, 0.9],
	[42.04, 0.95],
	[52.82, 1],
];

const MEASURED_TOTAL_SECONDS = 52.82;
const MEASURED_DURATION_SECONDS = 3.901;

function replay(trace: [number, number][], durationSeconds: number) {
	const estimator = new EtaEstimator({ durationSeconds });
	const estimates = trace.map(([elapsed, fraction]) => ({
		fraction,
		elapsed,
		actualRemaining: Math.max(0, MEASURED_TOTAL_SECONDS - elapsed),
		estimate: estimator.addSample(elapsed, fraction),
	}));
	return { estimator, estimates };
}

describe('EtaEstimator', () => {
	it('stays within a quarter of the remaining time on a measured clip', () => {
		const { estimates } = replay(MEASURED_TRACE, MEASURED_DURATION_SECONDS);
		for (const { fraction, actualRemaining, estimate } of estimates) {
			if (fraction < 0.05 || fraction >= 1) continue;
			expect(estimate.etaSeconds).not.toBeNull();
			const relativeError =
				Math.abs((estimate.etaSeconds as number) - actualRemaining) / actualRemaining;
			expect(relativeError).toBeLessThan(0.25);
		}
	});

	it('beats the linear projection late in the clip', () => {
		const { estimator, estimates } = replay(MEASURED_TRACE, MEASURED_DURATION_SECONDS);
		const summary = estimator.finish(MEASURED_TOTAL_SECONDS);
		const { model, linear } = summary.errors.late;
		expect(model.samples).toBeGreaterThan(0);
		expect(model.maeSeconds).toBeLessThan(6);
		expect(model.maeSeconds).toBeLessThan(linear.maeSeconds);
		expect(estimates.length).toBe(MEASURED_TRACE.length);
	});

	it('reserves the encoder flush for the end of the clip', () => {
		const duration = 12;
		const estimator = new EtaEstimator({ durationSeconds: duration });
		const total = 100;
		let last = estimator.addSample(0, 0);
		for (let fraction = 0.02; fraction <= 0.95; fraction += 0.01) {
			last = estimator.addSample(total * fraction, fraction);
		}
		expect(last.etaSeconds).not.toBeNull();
		expect(last.etaSeconds as number).toBeGreaterThan(total * 0.05);
		expect(last.etaSeconds as number).toBeLessThan(total * 0.15);
	});

	it('waits for enough progress before showing an estimate', () => {
		const estimator = new EtaEstimator({ durationSeconds: 6 });
		expect(estimator.addSample(0.2, 0.005).etaSeconds).toBeNull();
		expect(estimator.addSample(0.3, 0.015).etaSeconds).toBeNull();
		expect(estimator.addSample(0.9, 0.1).etaSeconds).not.toBeNull();
	});

	it('survives missing metadata and noisy progress', () => {
		const estimator = new EtaEstimator();
		expect(estimator.getShape().rampFraction).toBeCloseTo(0.2, 5);

		estimator.addSample(1, 0.1);
		const repeated = estimator.addSample(1, 0.1);
		const backwards = estimator.addSample(2, 0.05);
		const nanFraction = estimator.addSample(3, Number.NaN);
		const negative = estimator.addSample(-5, 0.4);

		for (const estimate of [repeated, backwards, nanFraction, negative]) {
			if (estimate.etaSeconds === null) continue;
			expect(Number.isFinite(estimate.etaSeconds)).toBe(true);
			expect(estimate.etaSeconds).toBeGreaterThanOrEqual(0);
		}
		expect(negative.etaSeconds).not.toBeNull();
		expect(negative.projectedTotalSeconds as number).toBeGreaterThanOrEqual(3);
	});
});
