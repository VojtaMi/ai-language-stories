import type { Language } from "../languages";
import { parseJsonResponse } from "../learnerState";
import { DEFAULT_TEXT_MODEL } from "../models";
import type { ChatMessage, Complete, SeparableVerb } from "../story";
import { readingStorySentences } from "./split";

type SeparableVerbExamples = NonNullable<Language["separableVerbs"]>;

const SEPARABLE_VERBS_MAX_TOKENS = 3000;
const TOKEN_PATTERN = /\p{L}+(?:[-’']\p{L}+)*/gu;

function separableVerbsPrompt(
	genre: Language,
	{ examples, prepositionExample }: SeparableVerbExamples,
) {
	return `You annotate a ${genre.label} reading story for a language-learning app. In the numbered sentences, find every separable verb whose particle stands apart from the verb, such as ${examples}. Ignore verbs written as one word. A word that begins its own prepositional phrase, as in ${prepositionExample}, is a preposition, not a particle.

For each one, return the sentence number; the span of words from the conjugated verb through its particle, copied exactly from that sentence; the dictionary form; and a concise English gloss of the whole verb as it is used here, in the same person and tense and without its object (gets up, picks up) — the short label a learner sees on hover.

Return only valid JSON matching exactly:
{"verbs":[{"sentence":1,"span":"…","lemma":"…","gloss":"…"}]}
Return {"verbs":[]} when there are none.`;
}

function separableVerbsMessages(
	genre: Language,
	examples: SeparableVerbExamples,
	sentences: StorySentence[],
): ChatMessage[] {
	return [
		{ role: "system", content: separableVerbsPrompt(genre, examples) },
		{
			role: "user",
			content: sentences
				.map((sentence, i) => `${i + 1}. ${sentence.text.trim()}`)
				.join("\n"),
		},
	];
}

interface StorySentence {
	part: number;
	/** Offset of the sentence within its part's text. */
	start: number;
	text: string;
}

function storySentences(genre: Language, partTexts: string[]): StorySentence[] {
	return partTexts.flatMap((partText, part) => {
		// The sentences concatenate back to the part text exactly.
		let start = 0;
		return readingStorySentences(partText, genre.dialogueQuotes).map((text) => {
			const sentence = { part, start, text };
			start += text.length;
			return sentence;
		});
	});
}

/**
 * Finds `span` as a run of whole tokens in the sentence; its first token is the
 * verb and its last the particle. Quoting the span, rather than the two words
 * alone, tells a particle from a matching preposition in the same sentence.
 */
export function locateSeparableVerb(
	sentence: string,
	span: string,
): { verbStart: number; particleStart: number } | null {
	const wanted = [...span.matchAll(TOKEN_PATTERN)].map((token) =>
		token[0].toLowerCase(),
	);
	if (wanted.length < 2) return null;
	const tokens = [...sentence.matchAll(TOKEN_PATTERN)];
	for (let i = 0; i + wanted.length <= tokens.length; i++) {
		if (wanted.every((word, j) => tokens[i + j][0].toLowerCase() === word)) {
			return {
				verbStart: tokens[i].index,
				particleStart: tokens[i + wanted.length - 1].index,
			};
		}
	}
	return null;
}

function parseSeparableVerbs(
	raw: string,
	sentences: StorySentence[],
	partCount: number,
): SeparableVerb[][] {
	const value = parseJsonResponse(raw) as { verbs?: unknown };
	if (!Array.isArray(value?.verbs)) {
		throw new Error("Separable-verb response has no verbs array.");
	}
	const byPart: SeparableVerb[][] = Array.from({ length: partCount }, () => []);
	for (const item of value.verbs) {
		const { sentence, span, lemma, gloss } = (item ?? {}) as Record<
			string,
			unknown
		>;
		const target =
			typeof sentence === "number" ? sentences[sentence - 1] : undefined;
		if (
			!target ||
			typeof span !== "string" ||
			typeof lemma !== "string" ||
			typeof gloss !== "string" ||
			!lemma.trim() ||
			!gloss.trim()
		) {
			continue;
		}
		const located = locateSeparableVerb(target.text, span);
		if (!located) continue;
		const verbStart = target.start + located.verbStart;
		const particleStart = target.start + located.particleStart;
		const part = byPart[target.part];
		// Each token joins at most one verb.
		if (
			part.some((other) =>
				[other.verbStart, other.particleStart].some(
					(offset) => offset === verbStart || offset === particleStart,
				),
			)
		) {
			continue;
		}
		part.push({
			verbStart,
			particleStart,
			lemma: lemma.trim(),
			gloss: gloss.trim(),
		});
	}
	return byPart;
}

/**
 * Finds every split separable verb in the story, grouped by part. A pair the
 * model misses only falls back to the per-word glosses, so an unusable
 * response yields no verbs rather than failing the story.
 */
export async function findSeparableVerbs(
	complete: Complete,
	genre: Language,
	partTexts: string[],
): Promise<SeparableVerb[][]> {
	const none = partTexts.map((): SeparableVerb[] => []);
	const examples = genre.separableVerbs;
	if (!examples) return none;
	const sentences = storySentences(genre, partTexts);
	if (sentences.length === 0) return none;
	const raw = await complete(
		separableVerbsMessages(genre, examples, sentences),
		SEPARABLE_VERBS_MAX_TOKENS,
		{ model: DEFAULT_TEXT_MODEL, reasoningEffort: "low" },
	);
	try {
		return parseSeparableVerbs(raw, sentences, partTexts.length);
	} catch (err) {
		console.warn("Could not parse separable verbs.", err);
		return none;
	}
}
