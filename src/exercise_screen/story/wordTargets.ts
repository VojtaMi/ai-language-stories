import type { LanguageId } from "../../languages";
import type { OccurrenceGloss, ReadingStoryPart } from "../../story";
import { isStoryName } from "../../storyVocabulary";
export const WORD_PATTERN = /(\p{L}+(?:[-’']\p{L}+)*|[^\p{L}]+)/gu;

/** What a tapped or hovered word looks up: one token, or a split verb as a whole. */
export interface WordTarget {
	/** Lookup, audio, and regeneration key: the token, or a split verb's lemma. */
	word: string;
	/** The word exactly as written; `steht … auf` for a split verb. */
	token: string;
	/** A single token of `token` that locates its sentence in the passage. */
	sentenceToken: string;
	translation: string;
	isName: boolean;
	/** The split verb's `verbStart`, so both of its tokens highlight together. */
	joined: number | null;
}

/** Each occurrence gloss under its word's offset, and a split verb's particle's. */
function occurrenceGlossesByOffset(
	glosses: OccurrenceGloss[] | undefined,
): Map<number, OccurrenceGloss> {
	const byOffset = new Map<number, OccurrenceGloss>();
	for (const gloss of glosses ?? []) {
		byOffset.set(gloss.start, gloss);
		if (gloss.partnerStart !== undefined) {
			byOffset.set(gloss.partnerStart, gloss);
		}
	}
	return byOffset;
}

/** The letters-only token at `offset`. */
function tokenAt(text: string, offset: number): string {
	return text.slice(offset).match(/^\p{L}+(?:[-’']\p{L}+)*/u)?.[0] ?? "";
}

export interface Glossary {
	languageId: LanguageId;
	nonTranslatableWords: string[];
	wordTranslations: Record<string, string> | null;
}

export function passageLookup(
	activeText: string,
	glosses: OccurrenceGloss[] | undefined,
	{ languageId, nonTranslatableWords, wordTranslations }: Glossary,
) {
	const activeGlosses = occurrenceGlossesByOffset(glosses);
	/** What the token at `offset` looks up, or null when it has no gloss. */
	return (token: string, offset: number): WordTarget | null => {
		const isName = isStoryName(token, nonTranslatableWords, languageId);
		const occurrence = isName ? undefined : activeGlosses.get(offset);
		if (occurrence?.partnerStart !== undefined && activeText) {
			const first = tokenAt(activeText, occurrence.start);
			const token = `${first} … ${tokenAt(activeText, occurrence.partnerStart)}`;
			return {
				word: occurrence.lemma ?? token,
				token,
				sentenceToken: first,
				translation: occurrence.lemma
					? `${occurrence.lemma} — ${occurrence.gloss}`
					: occurrence.gloss,
				isName: false,
				joined: occurrence.start,
			};
		}
		const translation = isName
			? "(name)"
			: (occurrence?.gloss ?? wordTranslations?.[token.toLowerCase()]);
		return translation
			? {
					word: token,
					token,
					sentenceToken: token,
					translation,
					isName,
					joined: null,
				}
			: null;
	};
}

interface ReviewPassage {
	part: number;
	text: string;
	offset: number;
	partner: number | undefined;
	translation: string;
}

/** One group per lookup. Only rotate between passages with the same gloss. */
export function reviewWords(
	parts: ReadingStoryPart[],
	lookups: string[],
	glossary: Glossary,
) {
	const wanted = new Set(lookups);
	const groups = new Map<string, ReviewPassage[]>();
	for (const [index, part] of parts.entries()) {
		if (!wanted.size) break;
		const lookup = passageLookup(part.text, part.occurrenceGlosses, glossary);
		for (const match of part.text.matchAll(WORD_PATTERN)) {
			if (!/\p{L}/u.test(match[1])) continue;
			const target = lookup(match[1], match.index);
			if (!target || target.isName) continue;
			const key = target.word.toLowerCase();
			if (!wanted.has(key)) continue;
			const passages = groups.get(key) ?? [];
			if (
				passages.length &&
				(passages[0].translation !== target.translation ||
					passages[passages.length - 1].part === index + 1)
			)
				continue;
			passages.push({
				part: index + 1,
				text: part.text,
				offset: match.index,
				partner: part.occurrenceGlosses?.find((g) => g.start === match.index)
					?.partnerStart,
				translation: target.translation,
			});
			groups.set(key, passages);
		}
	}
	return [...groups.values()];
}
