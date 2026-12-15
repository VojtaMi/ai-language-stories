import assert from "node:assert/strict";
import type { StoryChainStep } from "../scripts/simulate-reading-story-chain.ts";
import { cases } from "../scripts/story-eval/cases.ts";
import { checkChain, runPath } from "../scripts/story-eval/results.ts";
import { matching, parseReview } from "../scripts/story-eval/review.ts";
import { getLanguage, starterBriefForLanguage } from "../src/languages.ts";

const fixtures = await cases();
assert.equal(new Set(fixtures.map((c) => c.id)).size, fixtures.length);
assert.throws(() => runPath("../escape"));
const inputBrief = starterBriefForLanguage(getLanguage("esperanto"));
const nextStoryBrief = {
	...inputBrief,
	language: {
		...inputBrief.language,
		complexity: "harder" as const,
		progression: "advance" as const,
	},
};
const feedback = { difficulty: "tooEasy" as const, nextStoryTheme: "rain" };
const step: StoryChainStep = {
	index: 1,
	inputBrief,
	nextStoryBrief,
	explicitTheme: "",
	themeSource: "open-choice",
	preferences: { prefer: [], avoid: [] },
	feedback,
	handoffRecovered: false,
	recentStory: {
		genreId: "esperanto",
		motif: "reading",
		protagonist: "Mira",
		setting: "park",
		elements: ["book"],
	},
	story: {
		title: "La libro",
		storySummary: "Reading a book",
		languageFocus: "Present",
		generationBrief: inputBrief,
		parts: [{ text: "Mira legas." }],
		imageScenes: [{ prompt: "Reading", visible: ["Mira"] }],
		properNames: ["Mira"],
		visualElements: [{ name: "Mira", description: "reader" }],
	},
};
const scenario = { steps: [{ afterStory: feedback }] };
assert.deepEqual(checkChain(scenario, [step]), []);
const broken = structuredClone(step);
broken.story.imageScenes[0].visible = ["Miro"];
broken.nextStoryBrief.language.complexity = "similar";
broken.handoffRecovered = true;
const failures = checkChain({ steps: [...scenario.steps, ...scenario.steps] }, [
	broken,
	step,
]).join("\n");
for (const error of [
	"Fallback",
	"Unknown visual",
	"Difficulty",
	"Brief dropped",
	"theme mismatch",
])
	assert.ok(failures.includes(error), error);

const verdict = '{"winner":"A","reason":"Clearer"}';
assert.equal(parseReview(verdict, false).winner, "Baseline");
assert.equal(parseReview(verdict, true).winner, "Candidate");
assert.equal(
	parseReview('{"winner":"tie","reason":"Equivalent"}', true).winner,
	"Tie",
);
assert.throws(() => parseReview('{"winner":"Candidate"}', false));
const reference = {
	input: fixtures[0],
	ms: 1,
	revision: "fixture",
	model: "fixture",
	notes: [],
	issues: [],
};
assert.equal(matching([reference], fixtures[0]), reference);
assert.throws(() =>
	matching([reference], { ...fixtures[0], languageId: "german" }),
);

console.log("Story evaluation checks passed");
