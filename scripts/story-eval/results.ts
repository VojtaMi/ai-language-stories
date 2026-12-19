import { isDeepStrictEqual } from "node:util";
import type { ReadingStoryManuscript } from "../../src/reading_story/manuscript.ts";
import type { ManuscriptReview } from "../../src/reading_story/proofread.ts";
import {
	type ReadingStoryVisualPlan,
	readingImageParts,
} from "../../src/reading_story/visualPlan.ts";
import type {
	StoryChainScenario,
	StoryChainStep,
} from "../simulate-reading-story-chain.ts";
import type { StoryCase } from "./cases.ts";

export type Result = {
	input: StoryCase;
	revision: string;
	model: string;
	ms: number;
	notes: string[];
	issues: string[];
	visualPlan?: ReadingStoryVisualPlan;
	steps?: StoryChainStep[];
	manuscript?: ReadingStoryManuscript;
	edits?: {
		source?: string;
		logic: ManuscriptReview;
		proofread: ManuscriptReview;
	};
};
export function runPath(name: string) {
	if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(name))
		throw new Error("Invalid run name");
	return `.artifacts/story-eval/${name}`;
}

export function checkChain(
	scenario: StoryChainScenario,
	steps: StoryChainStep[],
) {
	const issues: string[] = [];
	if (steps.length !== scenario.steps.length) issues.push("Wrong story count");
	for (const [i, s] of steps.entries()) {
		const fail = (reason: string) => issues.push(`Story ${i + 1} · ${reason}`);
		const prior = steps[i - 1];
		const expected = scenario.steps[i];
		if (!expected) continue;
		if (prior && !isDeepStrictEqual(prior.nextStoryBrief, s.inputBrief))
			fail("Brief dropped");
		if (!isDeepStrictEqual(s.story.generationBrief, s.inputBrief))
			fail("Wrong generation brief");
		if (
			s.explicitTheme !==
			(expected.beforeStory?.theme ??
				scenario.steps[i - 1]?.afterStory?.nextStoryTheme?.trim() ??
				"")
		)
			fail("Explicit theme mismatch");
		if (
			!isDeepStrictEqual(
				s.feedback,
				expected.afterStory ?? { difficulty: "right" },
			)
		)
			fail("Feedback mismatch");
		if (s.generation?.logicCheck.error || s.generation?.proofread.error)
			fail("Manuscript review failed");
		if (s.handoffRecovered) fail("Fallback handoff");
		if (!s.recentStory) fail("Missing recent story memory");
		const { difficulty, wordLookups, learnerQuestions, recapResults } =
			s.feedback;
		const easy = difficulty === "tooEasy" || difficulty === "bitEasy";
		const hard = difficulty === "tooHard" || difficulty === "bitHard";
		const evidence =
			wordLookups?.length ||
			learnerQuestions?.length ||
			recapResults?.some((x) => x.attempts > 1);
		const allowed = hard
			? ["simpler"]
			: easy
				? ["harder", "similar"]
				: ["similar", "simpler"];
		if (
			!allowed
				.slice(0, evidence ? 2 : 1)
				.includes(s.nextStoryBrief.language.complexity)
		)
			fail("Difficulty outside bounds");
		const scale = hard
			? "minimal"
			: easy && s.inputBrief.language.complexity === "harder"
				? "simple"
				: s.inputBrief.narrativeScale;
		if (s.nextStoryBrief.narrativeScale !== scale)
			fail("Unexpected narrative scale");
		for (const issue of checkVisualPlan(s.story.parts, s.story)) fail(issue);
	}
	return issues;
}

export function checkVisualPlan(
	parts: { text: string }[],
	plan: ReadingStoryVisualPlan,
) {
	const issues: string[] = [];
	const { imageScenes, visualElements } = plan;
	if (!parts.length || parts.some((p) => !p.text.trim()))
		issues.push("Empty passage");
	if (imageScenes.length !== readingImageParts(parts.length).length)
		issues.push("Wrong scene count");
	if (
		imageScenes.some((scene) =>
			scene.visible.some(
				(name) => !visualElements.some((v) => v.name === name),
			),
		)
	)
		issues.push("Unknown visual element");
	if (imageScenes.some((scene) => !scene.prompt.trim()))
		issues.push("Empty scene prompt");
	return issues;
}
