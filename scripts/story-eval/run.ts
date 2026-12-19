import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import OpenAI from "openai";
import { getLanguage } from "../../src/languages.ts";
import { checkReadingManuscriptLogic } from "../../src/reading_story/logicCheck.ts";
import { generateReadingManuscript } from "../../src/reading_story/manuscript.ts";
import { proofreadReadingManuscript } from "../../src/reading_story/proofread.ts";
import {
	generateReadingVisualPlan,
	READING_STORY_VISUAL_MODEL,
} from "../../src/reading_story/visualPlan.ts";
import { completeStructuredAi } from "../../src/server/aiService.ts";
import type { Complete } from "../../src/story.ts";
import { scoreManuscriptDeterministically } from "../compare-text-models.ts";
import { loadCliLearnerContext } from "../generate-reading-story.ts";
import {
	parseStoryChainCliArgs,
	simulateChain,
} from "../simulate-reading-story-chain.ts";
import { cases, type StoryCase } from "./cases.ts";
import { report } from "./report.ts";
import {
	checkChain,
	checkVisualPlan,
	type Result,
	runPath,
} from "./results.ts";
import { matching, readResults } from "./review.ts";

const { values } = parseArgs({
	options: {
		name: { type: "string" },
		case: { type: "string" },
		compare: { type: "string" },
		edit: { type: "boolean" },
		judge: { type: "boolean" },
		list: { type: "boolean" },
	},
});
const all = await cases();
if (values.list) {
	for (const c of all)
		console.log(
			c.id,
			c.languageId,
			c.kind,
			c.kind === "chain" ? c.scenario.steps.length : 1,
		);
	process.exit(0);
}
const name = values.name ?? new Date().toISOString().replaceAll(/[:.]/g, "-");
const path = runPath(name);
const selection = values.case ?? "manuscript";
const selected = all.filter((c) =>
	[c.id, c.kind, "all"].some((key) => selection.split(",").includes(key)),
);
for (const filter of selection.split(","))
	if (!selected.some((c) => [c.id, c.kind, "all"].includes(filter)))
		throw new Error(`Unknown case: ${filter}`);
if (values.judge && !values.compare)
	throw new Error("--judge requires --compare");
if (
	values.edit &&
	(!values.compare || selected.some((c) => c.kind !== "manuscript"))
)
	throw new Error("--edit requires --compare and manuscript cases");
const baseline = values.compare ? await readResults(values.compare) : undefined;
if (baseline)
	for (const c of selected) {
		const prior = matching(baseline, c);
		if (values.edit && (!prior.manuscript || prior.edits))
			throw new Error("Editing requires original drafts");
	}
const revision =
	execFileSync("git", ["rev-parse", "--short", "HEAD"], {
		encoding: "utf8",
	}).trim() +
	(execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim()
		? "+dirty"
		: "");
await mkdir(".artifacts/story-eval", { recursive: true });
await mkdir(path);
console.log("Saving", path);
const results: Result[] = [];
for (const input of selected) {
	const start = Date.now();
	const options = parseStoryChainCliArgs([
		"--default-learner",
		"--language",
		input.languageId,
	]);
	console.log("Generating", input.id);
	const draft = values.edit && baseline ? matching(baseline, input) : undefined;
	const output = await generate(input, options, draft);
	results.push({
		input,
		revision,
		model:
			input.kind === "visual"
				? READING_STORY_VISUAL_MODEL
				: (draft?.model ?? options.model),
		ms: Date.now() - start,
		...output,
	});
	await writeFile(`${path}/results.json`, JSON.stringify(results, null, 2));
	console.log(output.issues);
}
await report(name, values.compare, values.judge);
if (results.some((r) => r.issues.length)) process.exitCode = 1;

async function generate(
	input: StoryCase,
	options: ReturnType<typeof parseStoryChainCliArgs>,
	draft?: Result,
) {
	if (input.kind === "chain") {
		const steps = await simulateChain(
			options,
			await loadCliLearnerContext(options),
			[],
			input.scenario,
		);
		return { steps, issues: checkChain(input.scenario, steps), notes: [] };
	}
	const ai = new OpenAI();
	const complete: Complete = (messages, max, settings) =>
		completeStructuredAi(
			ai,
			messages,
			max,
			settings?.model ?? options.model,
			process.env.ANTHROPIC_API_KEY ?? "",
			{ reasoningEffort: settings?.reasoningEffort },
		);
	const genre = getLanguage(input.languageId);
	if (input.kind === "visual") {
		const visualPlan = await generateReadingVisualPlan(
			complete,
			input.parts,
			input.cast,
			genre,
		);
		return {
			visualPlan,
			issues: checkVisualPlan(input.parts, visualPlan),
			notes: [],
		};
	}
	if (draft?.manuscript) {
		const logic = await checkReadingManuscriptLogic(
			complete,
			draft.manuscript,
			genre,
		);
		const proofread = await proofreadReadingManuscript(
			complete,
			logic.manuscript,
			genre,
		);
		const manuscript = proofread.manuscript;
		const edits = {
			source: values.compare,
			logic: logic.review,
			proofread: proofread.review,
		};
		const { notes } = scoreManuscriptDeterministically({ manuscript }, input);
		return {
			manuscript,
			edits,
			notes,
			issues:
				logic.review.error || proofread.review.error
					? ["Manuscript review failed"]
					: [],
		};
	}
	const manuscript = await generateReadingManuscript(
		complete,
		genre,
		input.storyPlot,
		input.brief,
		input.preferences,
	);
	const { notes } = scoreManuscriptDeterministically({ manuscript }, input);
	return { manuscript, notes, issues: [] as string[] };
}
