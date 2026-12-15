// Run against the Vite dev server. The save exists only in this browser context.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
	ignoreDefaultArgs: ["--hide-scrollbars"],
});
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
	const images = [
		"/api/story-images/practice/section_1.png",
		"/api/story-images/practice/section_2.png",
	];
	await page.route("**/api/gallery/practice", (route) =>
		route.fulfill({ json: images }),
	);
	await page.route("**/api/story-images/**", (route) =>
		route.fulfill({
			contentType: "image/svg+xml",
			body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="100%" height="100%" fill="tan"/></svg>',
		}),
	);
	await page.goto("/favicon.svg");
	await page.evaluate(async (images) => {
		const { localStoryStore } = await import("/src/storage/storyStore.ts");
		const { readingImageParts } = await import(
			"/src/reading_story/visualPlan.ts"
		);
		const parts = [
			{ text: "La kato dormas." },
			{ text: "La hundo vidas la katon. La kato dormas." },
		];
		const title = "Du bestoj";
		const saved = await localStoryStore.save({
			id: "practice",
			backgroundImageSource: "generated",
			backgroundImageUrl: images[1],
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
		await localStoryStore.save({
			...saved,
			id: "unfinished",
			title: "Alia rakonto",
			phase: "reading",
			currentTarget: parts[1].text,
			segments: saved.segments.slice(0, 1),
			backgroundImageUrl: undefined,
		});
		const older = {
			...saved,
			readingStory: {
				...saved.readingStory,
				visualElements: undefined,
				imageScenes: undefined,
				imagePrompts: ["A cat", "A dog"],
			},
			backgroundImageUrl: undefined,
		};
		await localStoryStore.save({ ...older, id: "old", title: "Malnova" });
		await localStoryStore.save({
			...older,
			id: "old-reading",
			title: "Nefinita",
			phase: "reading",
			currentTarget: parts[1].text,
			segments: saved.segments.slice(0, 1),
		});
		await localStoryStore.save({
			...older,
			id: "old-recap",
			title: "Resumo",
			phase: "reading",
		});
	}, images);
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
	await page.goto("/esperanto");
	await page.getByText("Continue · Part 2 of 2").waitFor();
	await page.getByText("2 stories finished", { exact: true }).waitFor();
	assert.ok(
		await page
			.getByRole("button", { name: "Nefinita", exact: true })
			.isDisabled(),
	);
	assert.ok(
		await page.getByRole("button", { name: "Resumo", exact: true }).isEnabled(),
	);
	await page.getByRole("button", { name: "Malnova", exact: true }).click();
	await page.getByText("Congratulations").waitFor();
	await page
		.getByRole("button", { name: "La kato dormas.", exact: true })
		.click();
	await page.getByText("Part 1 of 2").waitFor();
	const textToggle = page.getByRole("button", { name: /^(Hide|Show) text$/ });
	const checkText = async (visible) => {
		assert.equal(
			await textToggle.innerText(),
			visible ? "Hide text" : "Show text",
		);
		assert.equal(
			await textToggle.evaluate(
				(element) => getComputedStyle(element).textDecorationLine,
			),
			"none",
		);
		assert.equal(
			await page.locator(".story__reading-text").count(),
			Number(visible),
		);
	};
	await checkText(true);
	await textToggle.click();
	await checkText(false);
	assert.equal(await page.locator(".story__illustration").count(), 0);
	await page.getByRole("button", { name: /Back to menu/ }).click();
	await page.getByText("Saved stories").waitFor();
	await page.setViewportSize({ width: 1280, height: 800 });
	assert.ok(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	);
	await page.setViewportSize({ width: 375, height: 760 });
	const finished = page
		.locator(".saved-story")
		.filter({ hasText: "Du bestoj" });
	await finished.getByText("Finished").waitFor();
	assert.equal(
		await finished.locator(".saved-story__preview").innerText(),
		"La kato dormas.",
	);
	assert.ok(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	);
	const remove = page.getByRole("button", { name: "Delete Alia rakonto" });
	page.once("dialog", (dialog) => dialog.dismiss());
	await remove.click();
	await remove.waitFor();
	page.once("dialog", (dialog) => dialog.accept());
	await remove.click();
	await remove.waitFor({ state: "detached" });
	await finished
		.getByRole("button", { name: "Du bestoj", exact: true })
		.click();
	await page.getByText("Congratulations").waitFor();
	const press = async (name) =>
		page.getByRole("button", { name, exact: true }).click();
	assert.equal(
		await page.getByRole("button", { name: "Read again" }).count(),
		0,
	);
	await press("La kato dormas.");
	await page.getByText("Part 1 of 2").waitFor();
	await checkText(false);
	await textToggle.click();
	const word = page.getByRole("button", { name: "kato", exact: true });
	const decoration = () =>
		word.evaluate((element) => getComputedStyle(element).textDecorationLine);
	await page.mouse.move(0, 0);
	assert.equal(await decoration(), "none");
	await word.hover();
	assert.equal(await decoration(), "underline");
	await page.mouse.move(0, 0);
	const speed = page.getByRole("button", { name: /^Narration speed/ });
	const checkRate = async (rate) => {
		assert.equal(await speed.innerText(), `${rate}×`);
		await page.waitForFunction(
			(expected) => window.recording.playbackRate === expected,
			rate,
		);
	};
	await checkRate(1);
	assert.ok((await speed.boundingBox()).height >= 44);
	const style = (property) =>
		speed.evaluate(
			(element, property) => getComputedStyle(element)[property],
			property,
		);
	await page.mouse.move(0, 0);
	assert.equal(await style("appearance"), "none");
	const defaultColor = await style("color");
	const idleBackground = await style("backgroundColor");
	await speed.hover();
	assert.notEqual(await style("backgroundColor"), idleBackground);
	await page.mouse.move(0, 0);
	await speed.focus();
	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Tab");
	assert.ok(
		await speed.evaluate((element) => element.matches(":focus-visible")),
	);
	await page.keyboard.press("Space");
	await checkRate(0.9);
	await speed.blur();
	assert.notEqual(await style("color"), defaultColor);
	await speed.click();
	await checkRate(0.8);
	const background = () =>
		page.locator(".story-background--current").evaluate((element) => {
			const { backgroundImage, backgroundPosition, backgroundSize, filter } =
				getComputedStyle(element);
			return {
				backgroundImage,
				backgroundPosition,
				backgroundSize,
				filter,
				bounds: element.getBoundingClientRect().toJSON(),
			};
		});
	const backgroundBlur = () =>
		page
			.locator(".story-background--current")
			.evaluate(
				(element) => getComputedStyle(element, "::after").backdropFilter,
			);
	const mobileBackground = await background();
	assert.equal(await backgroundBlur(), "blur(5px)");
	await textToggle.click();
	const illustration = page.locator(".story__illustration img");
	await page
		.locator('.story__illustration img[src$="section_1.png"]')
		.waitFor();
	assert.deepEqual(await background(), mobileBackground);
	assert.equal(await backgroundBlur(), "blur(5px)");
	assert.equal(await page.locator(".controls button").count(), 1);
	assert.ok(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	);
	await press("Enlarge illustration");
	await page.getByRole("dialog", { name: "Story illustration" }).waitFor();
	assert.equal(await page.locator(".gallery-nav").count(), 0);
	assert.equal(
		await page.locator(".gallery-image").getAttribute("src"),
		images[0],
	);
	await page.keyboard.press("Escape");
	await page.getByRole("dialog").waitFor({ state: "detached" });
	await page.setViewportSize({ width: 1280, height: 800 });
	await press("Enlarge illustration");
	await press("Close illustration");
	await page.setViewportSize({ width: 1280, height: 1800 });
	const desktopBackground = await background();
	const spacer = await page.addStyleTag({
		content: "body::after { content: ''; display:block; height:200vh; }",
	});
	assert.deepEqual(await background(), desktopBackground);
	await spacer.evaluate((element) => element.remove());
	assert.equal(await backgroundBlur(), "blur(5px)");
	await textToggle.click();
	assert.equal(await backgroundBlur(), "none");
	assert.deepEqual(await background(), desktopBackground);
	await textToggle.click();
	assert.deepEqual(await background(), desktopBackground);
	await page.setViewportSize({ width: 375, height: 760 });
	assert.equal(await word.count(), 0);
	await page.evaluate(() => {
		window.firstAudio = window.recording;
	});
	await textToggle.click();
	await word.waitFor();
	await checkText(true);
	await textToggle.press("Space");
	await illustration.waitFor();
	assert.ok(await page.evaluate(() => window.firstAudio === window.recording));
	await press("Next part");
	await page.getByText("Part 2 of 2").waitFor();
	await checkText(false);
	assert.equal(await page.locator(".story__reading-text").count(), 0);
	assert.equal(await illustration.getAttribute("src"), images[1]);
	await textToggle.click();
	await page.getByRole("button", { name: "hundo", exact: true }).waitFor();
	await checkRate(0.8);
	await speed.click();
	await checkRate(1);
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
	assert.equal(await page.locator(".gallery-btn").count(), 0);
	assert.equal(await page.getByText("Review gallery").count(), 0);
	await press("Open gallery, 2 images");
	await page.getByAltText("Story scene 1 of 2").waitFor();
	await page.keyboard.press("ArrowRight");
	await page.getByAltText("Story scene 2 of 2").waitFor();
	await press("Previous image");
	await page.getByAltText("Story scene 1 of 2").waitFor();
	await press("Next image");
	await page.getByAltText("Story scene 2 of 2").waitFor();
	await page.keyboard.press("Escape");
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
	await page.getByText("Part 2 · 1 left").waitFor();
	await press("Show meaning");
	await press("Again");
	await page.getByText("Part 1 · 1 left").waitFor();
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
