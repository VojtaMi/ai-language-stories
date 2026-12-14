// Run against the Vite dev server. The save exists only in this browser context.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch();
try {
	const page = await browser.newPage({
		baseURL: process.argv[2] ?? "http://127.0.0.1:5173",
		viewport: { width: 375, height: 760 },
	});
	page.setDefaultTimeout(6000);
	const errors = [];
	page.on("pageerror", (error) => errors.push(String(error)));
	page.on("console", (message) => {
		if (message.type() === "error") errors.push(message.text());
	});
	await page.route("**/api/**", (route) => route.fulfill({ json: {} }));
	await page.goto("/favicon.svg");
	await page.evaluate(async () => {
		const { localStoryStore } = await import("/src/storage/storyStore.ts");
		const { readingImageParts } = await import(
			"/src/reading_story/visualPlan.ts"
		);
		const parts = [{ text: "La kato dormas." }, { text: "La hundo kuras." }];
		const title = "Du bestoj";
		await localStoryStore.save({
			id: "practice",
			genreId: "esperanto",
			title,
			updatedAt: new Date().toISOString(),
			messages: [],
			segments: parts.map(({ text }, id) => ({
				id,
				text,
				author: "ai",
				narrationAudio: {
					openingAudioUrl: "/sample.wav",
					openingAudioSource: "generated",
					openingAudioText: text,
				},
			})),
			currentTarget: null,
			phase: "finished",
			readingPartIndex: 2,
			readingStory: {
				title,
				parts,
				storySummary: title,
				languageFocus: "Animals",
				visualElements: ["kato"],
				properNames: [],
				imageScenes: readingImageParts(parts.length).map(() => ({
					visible: [],
					prompt: title,
				})),
			},
			wordTranslations: { kato: "cat", hundo: "dog" },
			storyWordLookups: ["kato", "hundo"],
		});
	});
	await page.addInitScript(() => {
		window.Audio = class extends Audio {
			constructor() {
				super();
				window.recording = this;
			}
			play() {
				return Promise.resolve();
			}
		};
	});
	await page.goto("/esperanto/story/practice");
	await page.getByText("Congratulations").waitFor();
	const press = async (name) =>
		page.getByRole("button", { name, exact: true }).click();
	assert.equal(
		await page.getByRole("button", { name: "Read again" }).count(),
		0,
	);
	await press("La kato dormas.");
	await page.getByText("Part 1 of 2").waitFor();
	await page.getByLabel("Narration speed").selectOption("0.75");
	await page.waitForFunction(() => window.recording.playbackRate === 0.75);
	await press("Next part");
	await page.getByText("Part 2 of 2").waitFor();
	await page.waitForFunction(() => window.recording.playbackRate === 0.75);
	assert.equal(await page.getByLabel("Narration speed").inputValue(), "0.75");
	assert.ok(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	);
	assert.equal(
		await page.getByRole("button", { name: "Previous part" }).count(),
		0,
	);
	await press("La kato dormas.");
	await page.locator(".segment__select").last().click();
	await press("Back to summary");
	assert.equal(await page.locator(".story__reading").count(), 0);
	await press("Review 2 words you looked up");
	const highlight = page.locator(".word-review mark");
	assert.equal(await highlight.innerText(), "kato");
	assert.equal(await page.locator(".word-review strong").count(), 0);
	await press("Show meaning");
	await page.getByText("cat", { exact: true }).waitFor();
	await press("Again");
	assert.equal(await highlight.innerText(), "hundo");
	await press("Show meaning");
	await press("Got it");
	assert.equal(await highlight.innerText(), "kato");
	await press("Show meaning");
	await press("Got it");
	await page.getByText("All words reviewed.").waitFor();
	await press("Review 2 words you looked up");
	await press("Stop review");
	assert.deepEqual(errors, []);
	console.log("Rereading passed");
} finally {
	await browser.close();
}
