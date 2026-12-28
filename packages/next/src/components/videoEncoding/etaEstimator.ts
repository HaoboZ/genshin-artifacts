export type EtaCheckpoint = {
	fraction: number;
	elapsedSeconds: number;
	etaSeconds: number | null;
	linearEtaSeconds: number | null;
};

export type EtaEstimate = {
	etaSeconds: number | null;
	linearEtaSeconds: number | null;
	projectedTotalSeconds: number | null;
	rawProjectedTotalSeconds: number | null;
	localRateSeconds: number | null;
	averageCostSeconds: number | null;
	prefixTotalSeconds: number | null;
	localTotalSeconds: number | null;
	localWeight: number;
};

export type EtaErrorStats = {
	samples: number;
	maeSeconds: number;
	biasSeconds: number;
};

export type EtaShape = {
	rampFraction: number;
	tailUnits: number;
	totalUnits: number;
};

export type EtaSummary = {
	elapsedSeconds: number;
	checkpoints: EtaCheckpoint[];
	shape: EtaShape;
	errors: {
		all: { model: EtaErrorStats; linear: EtaErrorStats };
		late: { model: EtaErrorStats; linear: EtaErrorStats };
	};
};

export type EtaEstimatorOptions = {
	durationSeconds?: number | null;
};

type Sample = { t: number; f: number };

type Prediction = {
	t: number;
	f: number;
	etaSeconds: number | null;
	linearEtaSeconds: number | null;
};

const BUCKET = 0.05;
const MARGINAL_WINDOW = 0.1;
const BUCKET_MEDIAN_COUNT = 3;
const BUCKET_MEDIAN_MIX = 0.5;
const MIN_FRACTION = 0.02;
const MIN_ELAPSED_SECONDS = 0.5;
const LATE_PROGRESS = 0.3;

// A clip does not encode at a constant cost per second. Measured on three
// 1080p60 clips (3.9s, 11.3s and 14.7s in the browser encoder) the cost profile
// has two repeatable ends: the opening ~1.5s of footage is several times
// cheaper than the plateau, and the final ~0.4s worth of work lands after
// progress reaches 100% (encoder flush). Both ends scale with the clip length,
// so the shape below is expressed in seconds of footage and converted to
// progress fractions per video.
const RAMP_SECONDS = 1.5;
const RAMP_MAX_FRACTION = 0.9;
const RAMP_START_DENSITY = 0.15;
const RAMP_EXPONENT = 1.8;
const TAIL_SECONDS = 0.4;
const DEFAULT_RAMP_FRACTION = 0.2;
const DEFAULT_TAIL_UNITS = 0.05;

// Early on the shape prior carries the estimate, because a handful of cheap
// buckets says nothing about the plateau. From a third of the way in the
// measured cost per unit progress takes over.
const LOCAL_WEIGHT_START = 0.25;
const LOCAL_WEIGHT_END = 0.6;

const SMOOTHING_UP = 0.25;
const SMOOTHING_DOWN = 0.1;

const DEFAULT_ESTIMATE: EtaEstimate = {
	etaSeconds: null,
	linearEtaSeconds: null,
	projectedTotalSeconds: null,
	rawProjectedTotalSeconds: null,
	localRateSeconds: null,
	averageCostSeconds: null,
	prefixTotalSeconds: null,
	localTotalSeconds: null,
	localWeight: 0,
};

export class EtaEstimator {
	private samples: Sample[] = [];
	private bucketCosts: number[] = [];
	private checkpoints: EtaCheckpoint[] = [];
	private predictions: Prediction[] = [];
	private lastCrossingTime = 0;
	private nextBucket = 1;
	private smoothedTotal: number | null = null;
	private lastFraction = 0;
	private lastEstimate: EtaEstimate = DEFAULT_ESTIMATE;
	private readonly shape: CostShape;

	constructor(options: EtaEstimatorOptions = {}) {
		this.shape = createCostShape(options.durationSeconds);
	}

	addSample(elapsedSeconds: number, rawFraction: number): EtaEstimate {
		if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) return this.lastEstimate;

		const safeFraction = Number.isFinite(rawFraction) ? rawFraction : this.lastFraction;
		const fraction = Math.max(this.lastFraction, Math.min(1, Math.max(0, safeFraction)));
		this.lastFraction = fraction;

		const previousSample = this.samples[this.samples.length - 1];
		const elapsed = previousSample ? Math.max(elapsedSeconds, previousSample.t) : elapsedSeconds;
		const sample: Sample = { t: elapsed, f: fraction };
		const changed = !previousSample || elapsed > previousSample.t || fraction > previousSample.f;
		if (changed) this.samples.push(sample);

		const crossed = this.recordCrossings(previousSample ?? { t: 0, f: 0 }, sample);
		const localRateSeconds = this.computeLocalRate(elapsed, fraction);
		const averageCostSeconds = fraction > 0 ? elapsed / fraction : null;
		const linearEtaSeconds =
			fraction >= MIN_FRACTION && elapsed > 0 ? (elapsed * (1 - fraction)) / fraction : null;

		const spentUnits = cumulativeUnits(fraction, this.shape);
		const density = densityAt(fraction, this.shape);
		const remainingUnits = this.shape.totalUnits - spentUnits;

		// Two readings of the same curve: how fast the clip has averaged so far
		// (stable, but blind to a changing cost profile) and how fast it is
		// going right now, scaled by how much of the remaining cost sits ahead
		// of the current density (adaptive, but noisy early).
		const prefixTotalSeconds =
			spentUnits > 0 && elapsed > 0 ? (elapsed * this.shape.totalUnits) / spentUnits : null;
		const localTotalSeconds =
			localRateSeconds !== null && density > 0
				? elapsed + (localRateSeconds * remainingUnits) / density
				: null;
		const localWeight = clamp(
			(fraction - LOCAL_WEIGHT_START) / (LOCAL_WEIGHT_END - LOCAL_WEIGHT_START),
			0,
			1,
		);

		let rawProjectedTotalSeconds: number | null = null;
		let projectedTotalSeconds: number | null = null;
		if (
			fraction >= MIN_FRACTION &&
			elapsed >= MIN_ELAPSED_SECONDS &&
			(prefixTotalSeconds !== null || localTotalSeconds !== null)
		) {
			if (prefixTotalSeconds !== null && localTotalSeconds !== null) {
				rawProjectedTotalSeconds =
					prefixTotalSeconds * (1 - localWeight) + localTotalSeconds * localWeight;
			} else {
				rawProjectedTotalSeconds = localTotalSeconds ?? prefixTotalSeconds;
			}

			if (this.smoothedTotal === null) {
				this.smoothedTotal = rawProjectedTotalSeconds;
			} else {
				const alpha =
					rawProjectedTotalSeconds > this.smoothedTotal ? SMOOTHING_UP : SMOOTHING_DOWN;
				this.smoothedTotal += alpha * (rawProjectedTotalSeconds - this.smoothedTotal);
			}
			if (this.smoothedTotal < elapsed) this.smoothedTotal = elapsed;
			projectedTotalSeconds = this.smoothedTotal;
		}

		const estimate: EtaEstimate = {
			etaSeconds:
				projectedTotalSeconds !== null ? Math.max(0, projectedTotalSeconds - elapsed) : null,
			linearEtaSeconds,
			projectedTotalSeconds,
			rawProjectedTotalSeconds,
			localRateSeconds,
			averageCostSeconds,
			prefixTotalSeconds,
			localTotalSeconds,
			localWeight,
		};
		this.lastEstimate = estimate;

		for (const crossing of crossed) {
			this.checkpoints.push({
				fraction: crossing.fraction,
				elapsedSeconds: crossing.elapsedSeconds,
				etaSeconds: estimate.etaSeconds,
				linearEtaSeconds: estimate.linearEtaSeconds,
			});
		}

		if (estimate.etaSeconds !== null || estimate.linearEtaSeconds !== null) {
			this.predictions.push({
				t: elapsed,
				f: fraction,
				etaSeconds: estimate.etaSeconds,
				linearEtaSeconds: estimate.linearEtaSeconds,
			});
		}

		return estimate;
	}

	getCheckpoints() {
		return this.checkpoints;
	}

	getLastEstimate() {
		return this.lastEstimate;
	}

	getShape(): EtaShape {
		return {
			rampFraction: round(this.shape.rampFraction, 3),
			tailUnits: round(this.shape.tailUnits, 4),
			totalUnits: round(this.shape.totalUnits, 4),
		};
	}

	finish(elapsedSeconds: number): EtaSummary {
		const evaluate = (
			records: Prediction[],
			key: 'etaSeconds' | 'linearEtaSeconds',
		): EtaErrorStats => {
			let count = 0;
			let absoluteSum = 0;
			let biasSum = 0;
			for (const record of records) {
				const predicted = record[key];
				if (predicted === null) continue;
				const actual = Math.max(0, elapsedSeconds - record.t);
				count += 1;
				absoluteSum += Math.abs(predicted - actual);
				biasSum += predicted - actual;
			}
			return count > 0
				? { samples: count, maeSeconds: absoluteSum / count, biasSeconds: biasSum / count }
				: { samples: 0, maeSeconds: 0, biasSeconds: 0 };
		};

		const late = this.predictions.filter((prediction) => prediction.f >= LATE_PROGRESS);
		return {
			elapsedSeconds,
			checkpoints: this.checkpoints,
			shape: this.getShape(),
			errors: {
				all: {
					model: evaluate(this.predictions, 'etaSeconds'),
					linear: evaluate(this.predictions, 'linearEtaSeconds'),
				},
				late: {
					model: evaluate(late, 'etaSeconds'),
					linear: evaluate(late, 'linearEtaSeconds'),
				},
			},
		};
	}

	private recordCrossings(previous: Sample, current: Sample) {
		const crossings: { fraction: number; elapsedSeconds: number }[] = [];
		let boundary = this.nextBucket * BUCKET;
		while (boundary <= current.f + 1e-9 && boundary <= 1 + 1e-9) {
			const elapsedSeconds = interpolateElapsed(previous, current, Math.min(1, boundary));
			this.bucketCosts.push(elapsedSeconds - this.lastCrossingTime);
			this.lastCrossingTime = elapsedSeconds;
			crossings.push({ fraction: Math.min(1, boundary), elapsedSeconds });
			this.nextBucket += 1;
			boundary = this.nextBucket * BUCKET;
		}
		return crossings;
	}

	private computeLocalRate(endT: number, endF: number): number | null {
		const windowRate = this.computeWindowRate(endT, endF);
		const bucketMedian = this.computeBucketMedianRate();
		if (windowRate === null) return bucketMedian;
		if (bucketMedian === null) return windowRate;
		return windowRate * (1 - BUCKET_MEDIAN_MIX) + bucketMedian * BUCKET_MEDIAN_MIX;
	}

	private computeWindowRate(endT: number, endF: number): number | null {
		const startFraction = Math.max(0, endF - MARGINAL_WINDOW);
		const span = endF - startFraction;
		if (span < 0.005) return null;
		const startT = startFraction <= 0 ? 0 : this.elapsedAtFraction(startFraction);
		if (startT === null) return null;
		const duration = endT - startT;
		if (!(duration > 0)) return null;
		return duration / span;
	}

	private computeBucketMedianRate(): number | null {
		const recent = this.bucketCosts.slice(-BUCKET_MEDIAN_COUNT).filter((cost) => cost > 0);
		if (recent.length === 0) return null;
		const sorted = [...recent].sort((a, b) => a - b);
		return sorted[Math.floor(sorted.length / 2)] / BUCKET;
	}

	private elapsedAtFraction(target: number): number | null {
		if (target <= 0) return 0;
		const samples = this.samples;
		if (samples.length === 0) return null;

		let low = 0;
		let high = samples.length - 1;
		while (low < high) {
			const middle = (low + high) >>> 1;
			if (samples[middle].f >= target) high = middle;
			else low = middle + 1;
		}

		const upper = samples[low];
		if (upper.f < target) return null;
		if (upper.f === target) return upper.t;

		const lower = low === 0 ? { t: 0, f: 0 } : samples[low - 1];
		const span = upper.f - lower.f;
		if (span <= 0) return upper.t;
		return lower.t + ((target - lower.f) / span) * (upper.t - lower.t);
	}
}

type CostShape = {
	rampFraction: number;
	startDensity: number;
	exponent: number;
	tailUnits: number;
	totalUnits: number;
};

function createCostShape(durationSeconds?: number | null): CostShape {
	const duration =
		typeof durationSeconds === 'number' && Number.isFinite(durationSeconds) && durationSeconds > 0
			? durationSeconds
			: null;
	const rampFraction = duration
		? Math.min(RAMP_MAX_FRACTION, RAMP_SECONDS / duration)
		: DEFAULT_RAMP_FRACTION;
	const tailUnits = duration ? TAIL_SECONDS / duration : DEFAULT_TAIL_UNITS;
	const shape: CostShape = {
		rampFraction,
		startDensity: RAMP_START_DENSITY,
		exponent: RAMP_EXPONENT,
		tailUnits,
		totalUnits: 0,
	};
	shape.totalUnits = cumulativeUnits(1, shape) + tailUnits;
	return shape;
}

// Relative encode cost per unit of progress: it climbs from startDensity to the
// plateau (1) across the opening ramp, stays flat, then the flush cost lands at
// the end.
function cumulativeUnits(fraction: number, shape: CostShape): number {
	const x = clamp(fraction, 0, 1);
	const { rampFraction: ramp, startDensity: start, exponent } = shape;
	if (ramp <= 0) return x;
	const rampArea = start * ramp + (1 - start) * (ramp / (exponent + 1));
	if (x <= ramp) {
		return start * x + (1 - start) * (ramp / (exponent + 1)) * Math.pow(x / ramp, exponent + 1);
	}
	return rampArea + (x - ramp);
}

function densityAt(fraction: number, shape: CostShape): number {
	const x = clamp(fraction, 0, 1);
	const { rampFraction: ramp, startDensity: start, exponent } = shape;
	if (ramp <= 0 || x >= ramp) return 1;
	return start + (1 - start) * Math.pow(x / ramp, exponent);
}

function interpolateElapsed(previous: Sample, current: Sample, targetFraction: number) {
	if (current.f <= previous.f) return current.t;
	const ratio = clamp((targetFraction - previous.f) / (current.f - previous.f), 0, 1);
	return previous.t + (current.t - previous.t) * ratio;
}

function round(value: number, digits: number) {
	const factor = Math.pow(10, digits);
	return Math.round(value * factor) / factor;
}

function clamp(value: number, min: number, max: number) {
	return Math.min(max, Math.max(min, value));
}
