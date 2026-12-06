import { GAP_X, GAP_Y } from './tag-cloud';

const SPREAD = 10;
const SPREAD_RANGE = 150;
const SPREAD_FLATNESS = 100;
const HOME_PULL = 0.02;
const HOME_YIELD = 0.03;
const MAKE_ROOM = 2;
const MAKE_ROOM_PASSES = 4;

export type Tag = {
	x: number;
	y: number;
	vx: number;
	vy: number;
	width: number;
	height: number;
	homeX: number;
	homeY: number;
};

type Limits = { minX: number; maxX: number; minY: number; maxY: number };

type Field<T extends Tag> = {
	tags: T[];
	held: () => T | null;
	limits: (tag: T) => Limits;
};

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

const eachPair = <T,>(items: T[], visit: (a: T, b: T) => void) => {
	items.forEach((a, first) => {
		for (let second = first + 1; second < items.length; second++) visit(a, items[second]);
	});
};

const pressure = (gap: number, alpha: number) => SPREAD * alpha * Math.max(0, 1 - Math.max(0, gap) / SPREAD_RANGE) ** 2;

export const settleHome =
	<T extends Tag>({ tags, held }: Field<T>) =>
	(alpha: number) => {
		for (const tag of tags) {
			if (tag === held()) {
				tag.homeX = tag.x;
				tag.homeY = tag.y;
				continue;
			}

			tag.homeX += (tag.x - tag.homeX) * HOME_YIELD;
			tag.homeY += (tag.y - tag.homeY) * HOME_YIELD;
			tag.vx += (tag.homeX - tag.x) * HOME_PULL * alpha;
			tag.vy += (tag.homeY - tag.y) * HOME_PULL * alpha;
		}
	};

export const spreadOut =
	<T extends Tag>({ tags, held, limits }: Field<T>) =>
	(alpha: number) => {
		eachPair(tags, (a, b) => {
			const deltaX = b.x - a.x;
			const deltaY = b.y - a.y;
			const gapX = Math.max(0, Math.abs(deltaX) - (a.width + b.width) / 2 - GAP_X);
			const gapY = Math.max(0, Math.abs(deltaY) - (a.height + b.height) / 2 - GAP_Y) * SPREAD_FLATNESS;
			const gap = Math.hypot(gapX, gapY);
			if (gap === 0 || gap >= SPREAD_RANGE) return;

			const push = pressure(gap, alpha) / gap;
			const pushX = gapX * push * Math.sign(deltaX);
			const pushY = (gapY * push * Math.sign(deltaY)) / SPREAD_FLATNESS;

			if (a !== held()) {
				a.vx -= pushX;
				a.vy -= pushY;
			}

			if (b !== held()) {
				b.vx += pushX;
				b.vy += pushY;
			}
		});

		for (const tag of tags) {
			if (tag === held()) continue;

			const { minX, maxX, minY, maxY } = limits(tag);
			tag.vx += pressure(tag.x - minX, alpha) - pressure(maxX - tag.x, alpha);
			tag.vy +=
				(pressure((tag.y - minY) * SPREAD_FLATNESS, alpha) - pressure((maxY - tag.y) * SPREAD_FLATNESS, alpha)) / SPREAD_FLATNESS;
		}
	};

export const keepApart = <T extends Tag>({ tags, held, limits }: Field<T>) => {
	const makeRoom = () => {
		eachPair(tags, (a, b) => {
			const deltaX = b.x + b.vx - a.x - a.vx;
			const deltaY = b.y + b.vy - a.y - a.vy;
			const reachX = (a.width + b.width) / 2 + GAP_X;
			const reachY = (a.height + b.height) / 2 + GAP_Y;
			const crowding = Math.min(reachX - Math.abs(deltaX), reachY - Math.abs(deltaY));
			if (crowding <= 0) return;

			const awayX = deltaX / reachX ** 2 || (deltaY === 0 ? 1 : 0);
			const awayY = deltaY / reachY ** 2;
			const room = (crowding * MAKE_ROOM) / Math.hypot(awayX, awayY);
			const shareA = a === held() ? 0 : b === held() ? 1 : 0.5;

			a.vx -= awayX * room * shareA;
			a.vy -= awayY * room * shareA;
			b.vx += awayX * room * (1 - shareA);
			b.vy += awayY * room * (1 - shareA);
		});
	};

	const stayInside = () => {
		for (const tag of tags) {
			const { minX, maxX, minY, maxY } = limits(tag);
			tag.vx = clamp(tag.x + tag.vx, minX, maxX) - tag.x;
			tag.vy = clamp(tag.y + tag.vy, minY, maxY) - tag.y;
		}
	};

	return () => {
		for (let pass = 0; pass < MAKE_ROOM_PASSES; pass++) {
			makeRoom();
			stayInside();
		}
	};
};
