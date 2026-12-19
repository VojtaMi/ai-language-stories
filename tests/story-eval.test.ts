import assert from "node:assert/strict";
import type { StoryChainStep } from "../scripts/simulate-reading-story-chain.ts";
import { cases } from "../scripts/story-eval/cases.ts";
import {
	checkChain,
	checkVisualPlan,
	runPath,
} from "../scripts/story-eval/results.ts";
import {
	matching,
	parseReview,
	reviewRubric,
	sample,
} from "../scripts/story-eval/review.ts";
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

const visuals = fixtures.filter((c) => c.kind === "visual");
assert.deepEqual(
	visuals.map((c) => c.id),
	[
		"visual-bakery",
		"visual-tea",
		"visual-bags",
		"visual-craft",
		"visual-bench",
		"visual-control",
	],
);
for (const c of visuals) {
	assert.ok(c.expectations.length && c.cast.length && c.parts.length);
	assert.ok(c.parts.every((p) => p.text.trim()));
}
const bakery = visuals[0];
assert.throws(
	() =>
		matching([{ ...reference, input: bakery }], {
			...bakery,
			expectations: [],
		}),
	/different baseline/,
);
const plan = {
	visualElements: [
		{ name: "Ivo", description: "blue shirt" },
		{ name: "loaf", description: "golden crust" },
	],
	properNames: ["Ivo"],
	imageScenes: ["Arrives", "Asks", "Eats"].map((prompt) => ({
		prompt,
		visible: ["Ivo"],
	})),
};
assert.deepEqual(checkVisualPlan(bakery.parts, plan), []);
assert.deepEqual(
	checkVisualPlan(bakery.parts, {
		...plan,
		imageScenes: [{ prompt: " ", visible: ["stranger"] }],
	}),
	["Wrong scene count", "Unknown visual element", "Empty scene prompt"],
);
const result = { ...reference, input: bakery, visualPlan: plan };
assert.deepEqual(
	sample(result),
	plan.imageScenes.map(({ prompt }, i) => ({
		shownPart: [1, 3, 5][i],
		sourceParts: [[1, 2], [3, 4], [5]][i],
		prompt,
		visualContext: "Ivo: blue shirt",
	})),
);
assert.throws(() => sample({ ...reference, input: bakery }), /Missing plan/);
assert.match(reviewRubric("visual"), /fixed expectation/);
assert.doesNotMatch(reviewRubric("manuscript"), /visualContext/);

console.log("Story evaluation checks passed");
