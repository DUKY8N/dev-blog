export const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase('ko');

export const searchTerms = (value: string) => value.trim().split(/\s+/).filter(Boolean);

export const tagToken = (tag: string) => normalize(`#${tag}`);

export const matchesEvery = (text: string, terms: string[]) => {
	const haystack = normalize(text);
	return terms.every((term) => haystack.includes(term));
};

export const wordBeingTyped = (value: string) => (/\s$/.test(value) ? '' : (searchTerms(normalize(value)).at(-1) ?? ''));

export const toggleTerm = (value: string, token: string) => {
	const terms = searchTerms(value);
	const others = terms.filter((term) => normalize(term) !== token);
	const next = others.length < terms.length ? others : [...terms, token];

	return next.length > 0 ? `${next.join(' ')} ` : '';
};

export const completeTypedWord = (value: string, token: string) => `${value.replace(/\S+$/, '')}${token} `;
