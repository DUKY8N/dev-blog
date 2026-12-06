export const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase('ko');

export const searchTerms = (value: string) => value.trim().split(/\s+/).filter(Boolean);
