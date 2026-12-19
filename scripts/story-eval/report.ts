import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { type Result, runPath } from "./results.ts";
import { matching, type Review, readResults, reviews } from "./review.ts";
import { illustrationScenes } from "./visual.ts";

function escapeHtml(text: string) {
	return text
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}
function fold(label: string, body: string) {
	return `<details><summary>${escapeHtml(label)}</summary><pre>${escapeHtml(body)}</pre></details>`;
}
function prose(title: string, parts: string[], language: string) {
	const text = parts.join(" ");
	const words = text.trim().split(/\s+/u).length;
	const sentences = [
		...new Intl.Segmenter(language === "german" ? "de" : "eo", {
			granularity: "sentence",
		}).segment(text),
	].length;
	return `<h3>${escapeHtml(title)}</h3><small>${words} words · ${sentences} sentences · ${(words / sentences).toFixed(1)} words per sentence</small>${parts.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}`;
}
function edits(r: Result) {
	if (!r.edits) return "";
	const changes = [...r.edits.logic.applied, ...r.edits.proofread.applied];
	const rows = changes
		.map(
			(change) =>
				`<p><del>${escapeHtml(change.original)}</del><br><ins>${escapeHtml(change.corrected)}</ins><br><small>${escapeHtml(change.reason ?? "")}</small></p>`,
		)
		.join("");
	return `<hr><b>${changes.length} ${changes.length === 1 ? "edit" : "edits"} applied</b>${rows}${fold("Editing history", JSON.stringify(r.edits, null, 2))}`;
}
function illustrations(
	name: string,
	id: string,
	number: number,
	scenes: ReturnType<typeof illustrationScenes>,
) {
	return scenes
		.map(({ shownPart, sourceParts, prompt, visualContext }) => {
			const image = `images/${id}/${number}/section_${shownPart}.webp`;
			const img = existsSync(`${runPath(name)}/${image}`)
				? `<img alt="Part ${shownPart}" src="../${name}/${image}">`
				: "";
			const duration =
				sourceParts.length > 1
					? ` · stays through part ${sourceParts.at(-1)}`
					: "";
			return (
				img +
				fold(
					`Part ${shownPart} illustration${duration}`,
					[prompt, visualContext].filter(Boolean).join("\n\n"),
				)
			);
		})
		.join("");
}
function card(name: string, r: Result) {
	const { languageId, id } = r.input;
	const body =
		r.input.kind === "visual" && r.visualPlan
			? illustrations(
					name,
					id,
					1,
					illustrationScenes(r.input.parts, r.visualPlan),
				)
			: r.manuscript
				? prose(r.manuscript.title, [r.manuscript.text], languageId)
				: r.steps
						?.map((s, i) => {
							const { story } = s;
							const scenes = illustrations(
								name,
								id,
								i + 1,
								illustrationScenes(story.parts, story),
							);
							return `<hr><small>Story ${i + 1} · ${escapeHtml(s.inputBrief.language.complexity)} → ${escapeHtml(s.feedback.difficulty ?? "unrated")} → ${escapeHtml(s.nextStoryBrief.language.complexity)}</small>${prose(
								story.title,
								story.parts.map((p) => p.text),
								languageId,
							)}${scenes}${fold("Feedback and next brief", JSON.stringify([s.feedback, s.nextStoryBrief], null, 2))}${fold("Editing history", JSON.stringify(s.generation ?? {}, null, 2))}`;
						})
						.join("");
	return `<article><b>${escapeHtml(name)}</b> <small>${escapeHtml(r.model)} · ${escapeHtml(r.revision)} · ${(r.ms / 1000).toFixed(1)}s</small>${r.issues.map((x) => `<div class="flag">${escapeHtml(x)}</div>`).join("")}${body}${edits(r)}${r.notes.length ? fold("Advisory checks", r.notes.join("\n")) : ""}</article>`;
}
export async function report(name: string, compare?: string, judge = false) {
	const current = await readResults(name);
	const baseline = compare ? await readResults(compare) : [];
	const verdicts: Record<string, Review> = compare
		? await reviews(name, compare, judge)
		: {};
	const counts = ["Candidate", "Tie", "Baseline"]
		.map(
			(w) =>
				`${w} ${Object.values(verdicts).filter((v) => v.winner === w).length}`,
		)
		.join(" · ");
	const sections = current
		.map((r) => {
			const { id, languageId } = r.input;
			const v = verdicts[id];
			const prior = compare ? card(compare, matching(baseline, r.input)) : "";
			const context =
				r.input.kind === "visual"
					? `<h3>${escapeHtml(r.input.title)}</h3><ol>${r.input.parts.map((p) => `<li>${escapeHtml(p.text)}</li>`).join("")}</ol><b>Expectations</b><ul>${r.input.expectations.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
					: "";
			return `<section id="${id}"><h2>${escapeHtml(id)} <small>${languageId}</small></h2>${context}${fold("Fixed inputs", JSON.stringify(r.input, null, 2))}<div class="pair">${prior}${card(name, r)}</div>${v ? fold(`Blind review · ${v.winner} · ${v.model}`, `${v.reason}\nFirst output shown to reviewer: ${v.first}`) : ""}</section>`;
		})
		.join("");
	const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Story review · ${name}</title>
 <style>body{margin:4vw auto;max-width:1120px;padding:0 4vw;background:#f6f5ef;color:#202e2c;font:16px/1.6 system-ui}h1,h2,h3,p{font-family:Georgia,serif;line-height:1.55}h3{margin-bottom:0;font-size:23px}p{font-size:19px}small,summary,a{font:14px/1.6 system-ui;color:#28665e}summary,a{cursor:pointer;font-weight:600}a{margin-right:1em}section{margin:3em 0}.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,390px),1fr));gap:16px;margin:12px 0}article{background:white;border:1px solid #d5dad6;padding:24px;border-radius:12px;min-width:0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.55 system-ui}img{width:100%}del{background:#ffebe6}ins{background:#dcf7de;text-decoration:none}.flag{color:#a12716}hr{border:0;border-top:1px solid #ddd;margin:2em 0 1em}</style>
 <h1>Story review · ${name}</h1><p>${current.length} cases · ${current.filter((r) => r.issues.length).length} flagged${Object.keys(verdicts).length ? ` · ${counts}` : ""}</p><nav>${current.map((r) => `<a href="#${r.input.id}">${escapeHtml(r.input.id)}</a>`).join("")}</nav>${sections}</html>`;
	const file = `${runPath(name)}/${compare ? `vs-${compare}` : "report"}.html`;
	await writeFile(file, html);
	console.log(resolve(file));
}
if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
	const { values } = parseArgs({
		options: {
			name: { type: "string" },
			compare: { type: "string" },
			judge: { type: "boolean" },
		},
	});
	if (!values.name || (values.judge && !values.compare))
		throw new Error("Specify --name RUN [--compare BASE [--judge]]");
	await report(values.name, values.compare, values.judge);
}
