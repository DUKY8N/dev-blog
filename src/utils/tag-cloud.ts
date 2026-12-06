type Size = { width: number; height: number };
type Placed = Size & { index: number; x: number; y: number };

export const GAP_X = 10;
export const GAP_Y = 3;

const COVERAGE = 0.62;
const GROWTH = 1.06;
const CANDIDATES = 200;
const VERTICAL_WEIGHT = 2.5;

const seededRandom = (seed: number) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
	return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
};

const roomiestSpot = (item: Size, placed: Placed[], reach: number, height: number, random: () => number) => {
	let best: { x: number; y: number } | null = null;
	let bestRoom = -Infinity;

	for (let candidate = 0; candidate < CANDIDATES; candidate++) {
		const x = (random() * 2 - 1) * (reach - item.width / 2);
		const y = item.height / 2 + random() * (height - item.height);
		let room = Infinity;

		for (const other of placed) {
			const gapX = Math.abs(x - other.x) - (item.width + other.width) / 2;
			const gapY = Math.abs(y - other.y) - (item.height + other.height) / 2;

			if (gapX < GAP_X && gapY < GAP_Y) {
				room = -Infinity;
				break;
			}

			room = Math.min(room, Math.hypot(Math.max(gapX, 0), Math.max(gapY, 0) * VERTICAL_WEIGHT));
		}

		if (room > bestRoom) {
			best = { x, y };
			bestRoom = room;
		}
	}

	return best;
};

const scatter = (sizes: Size[], reach: number, height: number, random: () => number) => {
	const widestFirst = sizes.map((size, index) => ({ ...size, index })).toSorted((a, b) => b.width - a.width);
	const placed: Placed[] = [];

	for (const item of widestFirst) {
		const spot = roomiestSpot(item, placed, reach, height, random);
		if (!spot) return null;

		placed.push({ ...item, ...spot });
	}

	return placed;
};

export const layoutCloud = (sizes: Size[], reach: number, seed: number) => {
	const random = seededRandom(seed);
	const area = sizes.reduce((sum, { width, height }) => sum + (width + GAP_X) * (height + GAP_Y), 0);
	let height = Math.max(...sizes.map((size) => size.height), area / (reach * 2 * COVERAGE));
	let placed = scatter(sizes, reach, height, random);

	while (!placed) {
		height *= GROWTH;
		placed = scatter(sizes, reach, height, random);
	}

	return {
		points: placed.toSorted((a, b) => a.index - b.index).map(({ x, y }) => ({ x, y })),
		left: Math.min(...placed.map(({ x, width }) => x - width / 2)),
		right: Math.max(...placed.map(({ x, width }) => x + width / 2)),
		top: Math.min(...placed.map(({ y, height }) => y - height / 2)),
		bottom: Math.max(...placed.map(({ y, height }) => y + height / 2)),
	};
};
