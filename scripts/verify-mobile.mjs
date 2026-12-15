// Run against Vite. All saves and API calls are isolated in this browser context.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const browser = await chromium.launch();
try {
	const page = await browser.newPage({
		baseURL: process.argv[2] ?? "http://127.0.0.1:5173",
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
	});
	page.setDefaultTimeout(5000);
	const errors = [];
	page.on("pageerror", (error) => errors.push(String(error)));
	page.on("console", (message) => {
		if (message.type() === "error") errors.push(message.text());
	});
	const scene = "/api/story-images/mobile/section_1.avif";
	await page.route("**/api/**", (route) => route.fulfill({ json: {} }));
	await page.route("**/api/word-audio", (route) =>
		route.fulfill({ json: { url: "data:audio/wav;base64," } }),
	);
	await page.route("**/api/gallery/mobile", (route) =>
		route.fulfill({ json: [scene] }),
	);
	await page.route("**/api/story-images/**", (route) =>
		route.fulfill({
			path: "public/images/finnish-story-hero.avif",
			contentType: "image/avif",
		}),
	);
	await page.goto("/favicon.svg");
	await page.evaluate(async (scene) => {
		const { localStoryStore } = await import("/src/storage/storyStore.ts");
		const { readingImageParts } = await import(
			"/src/reading_story/visualPlan.ts"
		);
		const parts = [
			{
				text: "Tavi iras al la lago. Li vidas la arbojn kaj la malgrandan domon apud la akvo. La suno brilas, kaj birdoj kantas en la arboj. Li sidas sur la bordo kaj atendas sian amikon.",
			},
			{ text: "Lia amiko venas. Ili iras kune al la domo." },
		];
		const title = "Apud la lago";
		await localStoryStore.save({
			id: "mobile",
			title,
			genreId: "esperanto",
			updatedAt: new Date().toISOString(),
			messages: [],
			phase: "finished",
			currentTarget: null,
			readingPartIndex: 2,
			backgroundImageUrl: scene,
			backgroundImageSource: "generated",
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
			readingStory: {
				title,
				parts,
				storySummary: title,
				languageFocus: "Nature",
				visualElements: ["lago"],
				properNames: ["Tavi"],
				imageScenes: readingImageParts(parts.length).map(() => ({
					visible: [],
					prompt: title,
				})),
			},
			wordTranslations: {
				iras: "goes, walks or travels toward a destination",
				lago: "lake",
				domon: "house",
				amikon: "friend",
			},
			storyWordLookups: ["lago"],
		});
	}, scene);
	await page.addInitScript(() => {
		window.Audio = class extends Audio {
			play() {
				return Promise.resolve();
			}
		};
	});
	await mkdir(".artifacts/mobile", { recursive: true });
	const shot = async (name) =>
		page.screenshot({ path: `.artifacts/mobile/${name}.png` });
	const fits = async () =>
		assert.ok(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
			"Horizontal overflow",
		);
	const button = (name) => page.getByRole("button", { name, exact: true });
	await page.goto("/esperanto");
	await button("Apud la lago").waitFor();
	for (const width of [320, 390, 600]) {
		await page.setViewportSize({ width, height: 844 });
		await fits();
		const poster = await page
			.locator(".lesson-hero")
			.evaluate((el) => getComputedStyle(el, "::before").backgroundSize);
		assert.equal(poster, "contain");
	}
	await page.setViewportSize({ width: 390, height: 844 });
	assert.ok(
		(await page.locator(".saved-story__footer").boundingBox()).width > 300,
	);
	await shot("menu");
	await fits();
	await button("Apud la lago").tap();
	await page.locator(".segment__select").first().tap();
	await page.getByText("Part 1 of 2").waitFor();
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.waitForTimeout(900);
	const illustration = button("Enlarge illustration");
	await illustration.waitFor();
	for (const width of [320, 390, 600]) {
		await page.setViewportSize({ width, height: 844 });
		const box = await illustration.boundingBox();
		assert.ok(box.width > width - 24);
		assert.ok(Math.abs(box.width / box.height - 16 / 9) < 0.01);
		await fits();
	}
	await page.setViewportSize({ width: 390, height: 844 });
	await shot("reader");
	for (const word of ["iras", "lago"]) {
		await button(word).tap();
		const popover = page.getByRole("status");
		await popover.waitFor();
		const box = await popover.boundingBox();
		assert.ok(
			box.x >= 0 &&
				box.x + box.width <= 390 &&
				box.y > 0 &&
				box.y + box.height < 844,
		);
		assert.ok(
			(
				await page
					.getByRole("button", { name: /Ask Esperanto Bot about/ })
					.boundingBox()
			)?.height >= 44,
		);
		await shot(`word-${word}`);
		await page.getByText("Part 1 of 2").tap();
		await popover.waitFor({ state: "detached" });
	}
	await button("Hide text").tap();
	await illustration.waitFor();
	await button("Show text").tap();
	await illustration.tap();
	await button("Close illustration").tap();
	const bot = button("Ask Esperanto Bot");
	const assertBot = async (tucked) =>
		page.waitForFunction(
			(hidden) =>
				getComputedStyle(document.querySelector(".language-bot-character"))
					.opacity === (hidden ? "0" : "1"),
			tucked,
		);
	await page.evaluate(() => window.scrollTo(0, 0));
	await assertBot(false);
	await page.evaluate(() => window.scrollTo(0, 140));
	await assertBot(true);
	await page.evaluate(() => window.scrollBy(0, -8));
	await page.waitForTimeout(200);
	await assertBot(true);
	await page.evaluate(() => window.scrollBy(0, -60));
	await assertBot(false);
	await bot.tap();
	const chat = page.getByRole("dialog", { name: "Esperanto Bot" });
	await chat.waitFor();
	await page.waitForTimeout(250);
	await shot("chat");
	for (const height of [420, 844]) {
		await page.setViewportSize({ width: 390, height });
		await page.waitForFunction(
			() =>
				document.querySelector(".language-chat-panel").getBoundingClientRect()
					.height === innerHeight,
		);
		const send = await button("Send").boundingBox();
		assert.ok(send.y + send.height <= height);
		await fits();
	}
	await button("Close Esperanto Bot").tap();
	await chat.waitFor({ state: "detached" });
	await page.setViewportSize({ width: 1000, height: 844 });
	assert.ok(await illustration.isHidden());
	await page.setViewportSize({ width: 390, height: 844 });
	await fits();
	await button("Next part").tap();
	await page.getByText("Part 2 of 2").waitFor();
	await page.waitForFunction(
		() =>
			document.querySelector(".story__reading").getBoundingClientRect().top <=
			10,
	);
	await button("Back to summary").tap();
	await page.evaluate(async () => {
		const { localStoryStore } = await import("/src/storage/storyStore.ts");
		const save = await localStoryStore.get("mobile");
		await localStoryStore.save({
			...save,
			phase: "recap",
			storyRecapLesson: {
				id: "exercise",
				title: "A walk by the lake",
				exercises: [
					{
						id: "match",
						type: "word-connect",
						title: "Match the words",
						hint: "Find each meaning.",
						pairs: [
							{ term: "malgrandan", meaning: "small" },
							{ term: "arbojn", meaning: "trees" },
							{ term: "amikon", meaning: "friend" },
						],
					},
					{
						id: "fill",
						type: "fill-missing-word",
						title: "Complete the sentence",
						hint: "Choose a word.",
						sentenceBeforeBlank: "Tavi iras al la ",
						sentenceAfterBlank: ".",
						answer: "lago",
						choices: ["lago", "bordo"],
					},
					{
						id: "question",
						type: "story-question",
						title: "Think back",
						hint: "Choose an answer.",
						question: "Who comes to the lake?",
						answer: "A friend",
						choices: ["A friend", "A teacher"],
					},
				],
			},
		});
	});
	await page.setViewportSize({ width: 320, height: 640 });
	await page.reload();
	await page.getByText("Match the words").waitFor();
	await fits();
	await page.waitForFunction(
		() =>
			document.querySelector(".story-recap").getBoundingClientRect().top <= 10,
	);
	assert.ok((await bot.boundingBox()).y >= 640);
	await shot("recap");
	for (const label of [
		"malgrandan",
		"small",
		"arbojn",
		"trees",
		"amikon",
		"friend",
		"lago",
		"A friend",
		"Continue",
	])
		await button(label).tap();
	await page.getByText("Congratulations").waitFor();
	await button("Just right").tap();
	await fits();
	assert.ok((await bot.boundingBox()).y >= 640);
	await shot("feedback");
	assert.deepEqual(errors, []);
	console.log("Mobile walkthrough passed");
} finally {
	await browser.close();
}
