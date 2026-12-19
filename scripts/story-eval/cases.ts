import { getLanguage, starterBriefForLanguage } from "../../src/languages.ts";
import { buildEvaluationCases } from "../compare-text-models.ts";
import {
	loadStoryChainScenario,
	type StoryChainScenario,
} from "../simulate-reading-story-chain.ts";
import { type VisualCase, visualCases } from "./visual.ts";

const starters = [
	[
		"esperanto",
		"tea",
		"Mira asks a waiter for tea. He brings coffee. She reminds him she ordered tea. He takes the coffee back and brings her tea. She thanks him and drinks it.",
		["Mira"],
	],
	[
		"esperanto",
		"bench",
		"Riko wants to read outside. The only bench in the park is wet. He finds a dry low wall next to the path, sits on it and reads his book.",
		["Riko"],
	],
	[
		"german",
		"bread",
		"Marta wants bread for lunch. There is only one big loaf. She asks for half. The baker cuts it, and she buys half and eats it for lunch.",
		["Marta"],
	],
	[
		"german",
		"bags",
		"Lena takes the wrong bag at a park bench. Ben points to the red star on his bag. Lena checks and sees the star, gives the bag back and picks up her own.",
		["Lena", "Ben"],
	],
] as const;
const manuscripts = [
	...buildEvaluationCases(
		["esperanto", "german"],
		["station-key", "garden-telescope", "storm-shops"],
	),
	...starters.map(([languageId, id, storyPlot, names]) => ({
		id,
		languageId,
		storyPlot,
		expectedNames: [...names],
		brief: starterBriefForLanguage(getLanguage(languageId)),
		preferences: { prefer: [], avoid: [] },
	})),
].map(({ id, languageId, storyPlot, expectedNames, brief, preferences }) => ({
	kind: "manuscript" as const,
	id,
	languageId,
	storyPlot,
	expectedNames,
	brief,
	preferences,
}));

type ChainCase = {
	kind: "chain";
	id: string;
	languageId: "esperanto" | "german";
	scenario: StoryChainScenario;
};
export type StoryCase = (typeof manuscripts)[number] | ChainCase | VisualCase;
export async function cases(): Promise<StoryCase[]> {
	return [
		...manuscripts,
		...visualCases,
		{
			kind: "chain",
			id: "feedback",
			languageId: "esperanto",
			scenario: await loadStoryChainScenario(
				"docs/story-feedback-scenario.json",
			),
		},
		{
			kind: "chain",
			id: "lost",
			languageId: "german",
			scenario: {
				steps: [
					{
						beforeStory: {
							theme: "A lost bag on a train and a stranger who helps find it",
						},
					},
				],
			},
		},
		{
			kind: "chain",
			id: "craft",
			languageId: "esperanto",
			scenario: {
				steps: [
					{
						beforeStory: {
							theme: "Turning two torn pieces of paper into a birthday card",
						},
					},
				],
			},
		},
	];
}
