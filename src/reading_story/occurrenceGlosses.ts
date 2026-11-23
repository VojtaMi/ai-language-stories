import type { Language } from "../languages";
import { parseJsonResponse } from "../learnerState";
import { DEFAULT_TEXT_MODEL } from "../models";
import type { ChatMessage, Complete, OccurrenceGloss } from "../story";
import { readingStorySentences } from "./split";

const OCCURRENCE_GLOSSES_MAX_TOKENS = 4000;
const TOKEN_PATTERN = /\p{L}+(?:[-’']\p{L}+)*/gu;

function separableVerbsTask(language: Language): string {
	const examples = language.separableVerbs;
	if (!examples) return "";
	return `

Also return every separable verb whose particle stands apart from the verb, such as ${examples.examples}, even when the glossary happens to fit. Its span runs from the conjugated verb through its particle, and it carries the verb's dictionary form as "lemma". A word that begins its own prepositional phrase, as in ${examples.prepositionExample}, is a preposition, not a particle.`;
}

function occurrenceGlossesPrompt(language: Language) {
	return `You check the hover glosses of a ${language.label} reading story for a language-learning app. Each word shows its glossary gloss wherever it appears, but one gloss per word form cannot fit every occurrence: a pronoun can mean she in one sentence and they in the next, a preposition changes with the verb it follows.

Read the numbered sentences against the glossary and return each occurrence whose glossary gloss is wrong or misleading in its sentence, with the gloss that fits there. Leave out occurrences the glossary already covers well.${separableVerbsTask(language)}

For each, return the sentence number; the span, which is the word copied exactly from that sentence; "occurrence" when the same span appears more than once in that sentence, counting from 1; and a concise English gloss in the person and tense used there, without objects (she, gives) — the short label a learner sees on hover.

Return only valid JSON matching exactly:
{"glosses":[{"sentence":1,"span":"…","occurrence":1,"gloss":"…"}${
		language.separableVerbs
			? ',{"sentence":2,"span":"…","lemma":"…","gloss":"…"}'
			: ""
	}]}
Return {"glosses":[]} when every glossary gloss fits.`;
}

function occurrenceGlossesMessages(
	language: Language,
	sentences: StorySentence[],
	wordTranslations: Record<string, string>,
): ChatMessage[] {
	return [
		{ role: "system", content: occurrenceGlossesPrompt(language) },
		{
			role: "user",
			content: [
				"Glossary:",
				JSON.stringify(wordTranslations),
				"",
				"Sentences:",
				...sentences.map((sentence, i) => `${i + 1}. ${sentence.text.trim()}`),
			].join("\n"),
		},
	];
}

interface StorySentence {
	part: number;
	/** Offset of the sentence within its part's text. */
	start: number;
	text: string;
}

function storySentences(
	language: Language,
	partTexts: string[],
): StorySentence[] {
	return partTexts.flatMap((partText, part) => {
		// The sentences concatenate back to the part text exactly.
		let start = 0;
		return readingStorySentences(partText, language.dialogueQuotes).map(
			(text) => {
				const sentence = { part, start, text };
				start += text.length;
				return sentence;
			},
		);
	});
}

/**
 * Finds the `occurrence`-th run of `span`'s whole tokens in the sentence and
 * returns the offsets of its first and last tokens. Quoting the span, rather
 * than two words, tells a particle from a matching preposition in the same
 * sentence. The span is matched as written first, so `sie` in "Sie isst sie"
 * is the object; only a span the model recased is matched ignoring case.
 */
export function locateSpan(
	sentence: string,
	span: string,
	occurrence = 1,
): { start: number; end: number } | null {
	const wanted = [...span.matchAll(TOKEN_PATTERN)].map((token) => token[0]);
	if (wanted.length === 0) return null;
	const tokens = [...sentence.matchAll(TOKEN_PATTERN)];
	const matches = (same: (a: string, b: string) => boolean) =>
		tokens.flatMap((token, i) =>
			i + wanted.length <= tokens.length &&
			wanted.every((word, j) => same(tokens[i + j][0], word))
				? [{ start: token.index, end: tokens[i + wanted.length - 1].index }]
				: [],
		);
	const exact = matches((a, b) => a === b);
	const found = exact.length
		? exact
		: matches((a, b) => a.toLowerCase() === b.toLowerCase());
	return found[occurrence - 1] ?? null;
}

function parseOccurrenceGlosses(
	raw: string,
	sentences: StorySentence[],
	partCount: number,
	wordTranslations: Record<string, string>,
): OccurrenceGloss[][] {
	const value = parseJsonResponse(raw) as { glosses?: unknown };
	if (!Array.isArray(value?.glosses)) {
		throw new Error("Occurrence-gloss response has no glosses array.");
	}
	const byPart: OccurrenceGloss[][] = Array.from(
		{ length: partCount },
		() => [],
	);
	for (const item of value.glosses) {
		const { sentence, span, occurrence, lemma, gloss } = (item ?? {}) as Record<
			string,
			unknown
		>;
		const target =
			typeof sentence === "number" ? sentences[sentence - 1] : undefined;
		if (
			!target ||
			typeof span !== "string" ||
			typeof gloss !== "string" ||
			!gloss.trim()
		) {
			continue;
		}
		const located = locateSpan(
			target.text,
			span,
			typeof occurrence === "number" && occurrence >= 1 ? occurrence : 1,
		);
		if (!located) continue;
		const start = target.start + located.start;
		const partner =
			located.end === located.start ? undefined : target.start + located.end;
		// A single word glossed as the glossary already has it changes nothing.
		if (partner === undefined) {
			const word = target.text
				.slice(located.start)
				.match(TOKEN_PATTERN)?.[0]
				.toLowerCase();
			const known = word ? wordTranslations[word] : undefined;
			if (known?.trim().toLowerCase() === gloss.trim().toLowerCase()) continue;
		}
		const offsets = partner === undefined ? [start] : [start, partner];
		const part = byPart[target.part];
		// Each word takes at most one occurrence gloss.
		if (
			part.some((other) =>
				offsets.some(
					(offset) => offset === other.start || offset === other.partnerStart,
				),
			)
		) {
			continue;
		}
		part.push({
			start,
			...(partner !== undefined ? { partnerStart: partner } : {}),
			...(partner !== undefined && typeof lemma === "string" && lemma.trim()
				? { lemma: lemma.trim() }
				: {}),
			gloss: gloss.trim(),
		});
	}
	return byPart;
}

/**
 * Glosses the occurrences that the per-form glossary gets wrong in context,
 * and joins each split separable verb, grouped by part. Anything missed falls
 * back to the glossary, so an unusable response yields no occurrence glosses
 * rather than failing the story.
 */
export async function findOccurrenceGlosses(
	complete: Complete,
	language: Language,
	partTexts: string[],
	wordTranslations: Record<string, string>,
): Promise<OccurrenceGloss[][]> {
	const none = partTexts.map((): OccurrenceGloss[] => []);
	try {
		const sentences = storySentences(language, partTexts);
		if (sentences.length === 0) return none;
		const raw = await complete(
			occurrenceGlossesMessages(language, sentences, wordTranslations),
			OCCURRENCE_GLOSSES_MAX_TOKENS,
			{ model: DEFAULT_TEXT_MODEL, reasoningEffort: "low" },
		);
		return parseOccurrenceGlosses(
			raw,
			sentences,
			partTexts.length,
			wordTranslations,
		);
	} catch (err) {
		console.warn("Could not find the story's occurrence glosses.", err);
		return none;
	}
}
