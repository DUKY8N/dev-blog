import { getCollection, type CollectionEntry } from 'astro:content';

export const sections = {
	notes: '새롭게 배운 개념과 내용을 정리하고 기록하는 공간입니다.',
	logs: '무언가를 시도하고 부딪히면서 쌓인 경험을 담는 공간입니다.',
	thoughts: '회고와 커리어, 공부 방향성 등 개발자로서 하는 고민과 생각을 담는 공간입니다.',
};

export const sectionTitle = (section: string) => section[0].toUpperCase() + section.slice(1);

const seoulDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });

export const formatDate = (date: Date) => seoulDate.format(date);

export const getEntriesBySection = async () => {
	const entries = await getCollection('blog');
	const newestFirst = entries.toSorted((a, b) => b.data.date.valueOf() - a.data.date.valueOf());

	return Object.groupBy(newestFirst, (entry) => entry.id.split('/')[0]);
};

export const listTags = (entries: CollectionEntry<'blog'>[]) =>
	Object.entries(Object.groupBy(entries.flatMap((entry) => entry.data.tags), (tag) => tag))
		.toSorted(([a, usesA = []], [b, usesB = []]) => usesB.length - usesA.length || a.localeCompare(b))
		.map(([tag]) => tag);
